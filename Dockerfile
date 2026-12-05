FROM node:20-slim

# Cài đặt FFmpeg (nén/cắt MP3), Poppler/Python (xử lý PDF scan), Unzip (giải nén .zip) và Microsoft Edge Neural TTS (edge-tts)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    poppler-utils \
    unzip \
    python3 \
    python3-pip \
    ca-certificates \
    && pip3 install --no-cache-dir --break-system-packages edge-tts \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package.json và cài đặt thư viện
COPY package*.json ./
RUN npm install --omit=dev

# Copy toàn bộ mã nguồn ứng dụng
COPY . .

# Tạo thư mục lưu trữ Persistent Volume cho Coolify (Bao gồm thư mục tổng /app/books)
RUN mkdir -p /app/books /app/data/courses /app/data/uploads /app/data/audio /app/data/users

EXPOSE 3000

CMD ["node", "server.js"]
