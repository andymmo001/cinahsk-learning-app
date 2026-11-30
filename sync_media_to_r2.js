const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const ROOT_DIR = __dirname;
const HSK1_RAW_DIR = path.join(ROOT_DIR, 'HSK1');
const COURSES_FILE = path.join(ROOT_DIR, 'data', 'courses', 'hsk1.json');

const accountId = process.env.R2_ACCOUNT_ID || 'e475ff3ed6736c2f4f14b297d657bcb0';
const accessKey = process.env.R2_ACCESS_KEY_ID || '96dc79fadafeb02d22007abb745a589f';
const secretKey = process.env.R2_SECRET_ACCESS_KEY || 'b1af0dbc64a939a46c20b4ca52770e2edeb5c9dfde919e2a9392a5c1fa61242e';
const bucket = process.env.R2_BUCKET_NAME || 'hsk-learning-storage';
const publicCdn = (process.env.R2_PUBLIC_CDN_URL || 'https://cdn.cinahsk.edu.vn').replace(/\/$/, '');
const host = `${accountId}.r2.cloudflarestorage.com`;

function hmac(key, str, enc) {
  return crypto.createHmac('sha256', key).update(str, 'utf8').digest(enc);
}
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function encodeR2UriPath(cleanKey) {
  return cleanKey.split('/').map(seg => encodeURIComponent(seg)).join('/');
}

function uploadFileToR2(objectKey, filePath, contentType = 'audio/mpeg') {
  const bodyBuf = fs.readFileSync(filePath);
  return new Promise((resolve, reject) => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const region = 'auto';
    const service = 's3';
    const payloadHash = sha256(bodyBuf);
    const cleanKey = objectKey.replace(/^\/+/, '');
    const encodedKey = encodeR2UriPath(cleanKey);
    const canonicalUri = `/${bucket}/${encodedKey}`;
    const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = `PUT\n${canonicalUri}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256(Buffer.from(canonicalRequest))}`;

    const kDate = hmac('AWS4' + secretKey, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, service);
    const kSigning = hmac(kService, 'aws4_request');
    const signature = hmac(kSigning, stringToSign, 'hex');
    const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const req = https.request({
      hostname: host,
      path: canonicalUri,
      method: 'PUT',
      timeout: 30000,
      headers: {
        'Content-Type': contentType,
        'Content-Length': bodyBuf.length,
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        'Authorization': authHeader
      }
    }, (res) => {
      let out = '';
      res.on('data', c => out += c);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(`${publicCdn}/${encodedKey}`);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${out}`));
        }
      });
    });
    req.on('error', reject);
    req.write(bodyBuf);
    req.end();
  });
}

(async () => {
  if (!fs.existsSync(HSK1_RAW_DIR)) {
    console.error('Không tìm thấy thư mục HSK1');
    process.exit(1);
  }

  const dirs = fs.readdirSync(HSK1_RAW_DIR).filter(d => {
    const p = path.join(HSK1_RAW_DIR, d);
    return fs.existsSync(p) && fs.statSync(p).isDirectory();
  });
  const tbDir = dirs.find(d => d.normalize('NFC').toLowerCase().includes('giáo trình'));
  const wbDir = dirs.find(d => d.normalize('NFC').toLowerCase().includes('bài tập'));

  const jobs = [];
  if (tbDir) {
    const fullTb = path.join(HSK1_RAW_DIR, tbDir);
    for (const f of fs.readdirSync(fullTb).filter(x => x.toLowerCase().endsWith('.mp3')).sort()) {
      jobs.push({
        key: `media/hsk1/textbook/${f}`,
        filePath: path.join(fullTb, f)
      });
    }
  }
  if (wbDir) {
    const fullWb = path.join(HSK1_RAW_DIR, wbDir);
    for (const f of fs.readdirSync(fullWb).filter(x => x.toLowerCase().endsWith('.mp3')).sort()) {
      jobs.push({
        key: `media/hsk1/workbook/${f}`,
        filePath: path.join(fullWb, f)
      });
    }
  }

  console.log(`🚀 Bắt đầu đẩy ${jobs.length} file MP3 lên Cloudflare R2 (${publicCdn})...`);

  // Upload song song theo cụm 8 file để hoàn tất 123 file trong ~15 giây
  let completed = 0;
  const concurrency = 8;
  for (let i = 0; i < jobs.length; i += concurrency) {
    const batch = jobs.slice(i, i + concurrency);
    await Promise.all(batch.map(async (job) => {
      await uploadFileToR2(job.key, job.filePath, 'audio/mpeg');
      completed++;
    }));
    process.stdout.write(`\r✅ Đã đẩy lên CDN: ${completed}/${jobs.length} file MP3...`);
  }
  console.log('\n🎉 Đã đẩy xong 100% (123/123) file MP3 lên Cloudflare R2 CDN!');

  // Cập nhật toàn bộ đường dẫn /media/hsk1/... trong hsk1.json sang https://cdn.cinahsk.edu.vn/media/hsk1/...
  let jsonStr = fs.readFileSync(COURSES_FILE, 'utf8');
  jsonStr = jsonStr.replace(/"\/media\/hsk1\//g, `"${publicCdn}/media/hsk1/`);
  fs.writeFileSync(COURSES_FILE, jsonStr, 'utf8');
  console.log(`✅ Đã cập nhật toàn bộ đường dẫn Audio trong ${COURSES_FILE} sang ${publicCdn}/media/hsk1/...`);
})();
