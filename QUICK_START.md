# 🚀 Quick Start Guide

Bu rehber, RAG sistemini **5 dakikada** çalıştırmanızı sağlar.

## ✅ Ön Kontroller

### 1. Node.js Kontrolü

```bash
node --version
# v18.0.0 veya üzeri olmalı
```

### 2. Ollama Kontrolü

```bash
ollama --version
```

**Eğer Ollama kurulu değilse:**

- İndir: https://ollama.ai/download
- Kur ve başlat

---

## 🎯 3 Adımda Başlangıç

### Adım 1: Ollama'yı Hazırlayın

```bash
# Ollama'yı başlatın (Windows: Start Menu > Ollama)

# Gerekli modelleri indirin (tek seferlik, ~2-3 GB)
ollama pull llama3.2
ollama pull nomic-embed-text

# Kontrol edin
ollama list
```

Çıktı şöyle olmalı:

```
NAME                    ID              SIZE
llama3.2:latest         ...             2.0 GB
nomic-embed-text:latest ...             274 MB
```

---

### Adım 2: Sunucuyu Başlatın

```bash
# Proje dizinine gidin
cd e:\Yazilim\rag

# Sunucuyu başlatın
npm start
```

**Beklenen çıktı:**

```
🚀 Server started successfully
📍 Environment: development
🌐 Server running on http://0.0.0.0:3000
💚 Health Check: http://0.0.0.0:3000/api/v1/health
```

---

### Adım 3: Dokümantasyonları Yükleyin ve Test Edin

**Yeni bir terminal açın:**

```bash
# Health check (Ollama bağlantısını kontrol eder)
curl http://localhost:3000/api/v1/health

# Dokümantasyonları yükle
curl -X POST http://localhost:3000/api/v1/ingest

# İlk sorunuzu sorun!
curl -X POST http://localhost:3000/api/v1/query \
  -H "Content-Type: application/json" \
  -d "{\"question\": \"How do I get started?\"}"
```

---

## 🎨 PowerShell Kullanıyorsanız

```powershell
# Health check
Invoke-RestMethod -Uri http://localhost:3000/api/v1/health

# Dokümantasyonları yükle
Invoke-RestMethod -Uri http://localhost:3000/api/v1/ingest -Method POST

# Soru sor
$body = @{
    question = "How do I get started?"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:3000/api/v1/query `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

---

## 🌐 Tarayıcıdan Test

1. **Health Check:**

   ```
   http://localhost:3000/api/v1/health
   ```

2. **API Ana Sayfa:**

   ```
   http://localhost:3000/api/v1
   ```

3. **Postman/Insomnia ile sorgu:**
   - Method: `POST`
   - URL: `http://localhost:3000/api/v1/query`
   - Body (JSON):
     ```json
     {
       "question": "How do I authenticate?",
       "maxSources": 5
     }
     ```

---

## ❓ Sorun mu Var?

### Ollama Bağlanamıyor

**Hata:**

```
Failed to connect to Ollama at http://localhost:11434
```

**Çözüm:**

```bash
# Ollama çalışıyor mu kontrol edin
ollama serve

# Veya Windows'da Ollama uygulamasını başlatın
```

---

### Modeller Eksik

**Hata:**

```
Model llama3.2 not found
```

**Çözüm:**

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

---

### Port Kullanımda

**Hata:**

```
Port 3000 is already in use
```

**Çözüm:**
`.env` dosyasında `PORT` değiştirin:

```env
PORT=3001
```

---

## 📚 Daha Fazla Bilgi

- **Detaylı Dokümantasyon:** [README.md](./README.md)
- **API Referansı:** [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- **Proje Detayları:** [walkthrough.md](../brain/a695b701-1ed0-47c3-ac43-67dd67727efc/walkthrough.md)

---

## 🎉 Hazırsınız!

Artık dokümantasyonlarınız hakkında yapay zekaya soru sorabilirsiniz! 🚀

**Önerilen ilk sorular:**

- "What is this documentation about?"
- "How do I get started?"
- "How do I authenticate?"
- "What are the API endpoints?"
