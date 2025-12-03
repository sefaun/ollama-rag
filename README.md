# RAG Documentation Q&A System

> **Profesyonel RAG (Retrieval Augmented Generation) tabanlı dokümantasyon soru-cevap sistemi**

Ollama kullanarak dokümantasyonlarınızı yapay zekaya öğretin ve API üzerinden akıllı soru-cevap alın.

## 🌟 Özellikler

- ✅ **RAG Pipeline**: Retrieval Augmented Generation ile doğru ve kaynak destekli cevaplar
- ✅ **Ollama Integration**: Yerel LLM - verileriniz dışarı çıkmaz
- ✅ **Vector Database**: ChromaDB ile hızlı semantik arama
- ✅ **Professional Architecture**: Services, Controllers, Middleware katmanları
- ✅ **Production Ready**: Logging, error handling, validation, rate limiting
- ✅ **Multi-format Support**: Markdown, JSON, Text dosyaları
- ✅ **Source Citation**: Cevaplar kaynak referanslarıyla gelir

## 📋 Gereksinimler

- **Node.js** >= 18.0.0
- **Ollama** (yerel LLM server)
- **npm** veya **yarn**

## 🚀 Hızlı Başlangıç

### 1. Ollama Kurulumu

Önce Ollama'yı yükleyin: [https://ollama.ai](https://ollama.ai)

```bash
# Gerekli modelleri indirin
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 2. Proje Kurulumu

```bash
# Bağımlılıkları yükleyin
npm install

# Environment dosyasını oluşturun
cp .env.example .env

# Ayarları düzenleyin (isteğe bağlı)
# nano .env
```

### 3. Sunucuyu Başlatın

```bash
npm start
```

Sunucu `http://localhost:3000` adresinde çalışacaktır.

### 4. Dokümantasyonları Yükleyin

```bash
curl -X POST http://localhost:3000/api/v1/ingest
```

### 5. Soru Sorun!

```bash
curl -X POST http://localhost:3000/api/v1/query \
  -H "Content-Type: application/json" \
  -d '{"question": "How do I get started?"}'
```

## 📁 Proje Yapısı

```
rag/
├── src/
│   ├── config/              # Yapılandırma
│   │   ├── index.js         # Merkezi config
│   │   └── logger.js        # Winston logger
│   ├── controllers/         # İstek yöneticileri
│   │   ├── IngestController.js
│   │   ├── QueryController.js
│   │   └── HealthController.js
│   ├── services/            # İş mantığı
│   │   ├── DocumentLoaderService.js
│   │   ├── VectorStoreService.js
│   │   └── RAGService.js
│   ├── middleware/          # Express middleware
│   │   ├── errorHandler.js
│   │   ├── validation.js
│   │   └── requestLogger.js
│   ├── models/              # Veri modelleri
│   │   ├── errors.js
│   │   └── schemas.js
│   ├── utils/               # Yardımcı fonksiyonlar
│   │   ├── fileUtils.js
│   │   └── responseFormatter.js
│   ├── routes/              # API yönlendirmeleri
│   │   └── index.js
│   └── app.js               # Express app
├── docs/                    # Dokümantasyonlarınız buraya
├── logs/                    # Uygulama logları
├── data/                    # ChromaDB veritabanı
├── server.js                # Giriş noktası
├── package.json
└── .env                     # Ortam değişkenleri
```

## 🔧 Yapılandırma

`.env` dosyasındaki ayarlar:

```env
# Server
PORT=3000

# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
OLLAMA_EMBEDDING_MODEL=nomic-embed-text

# Dokümantasyon
DOCS_PATH=./docs
CHUNK_SIZE=1000
CHUNK_OVERLAP=200

# RAG
MAX_RETRIEVAL_RESULTS=5
```

## 📚 API Endpoints

### Sağlık Kontrolü

```bash
GET /api/v1/health
```

### Dokümantasyon Yükleme

```bash
POST /api/v1/ingest
Content-Type: application/json

{
  "clearExisting": false  // Mevcut dökümanları temizle (opsiyonel)
}
```

### Soru Sorma

```bash
POST /api/v1/query
Content-Type: application/json

{
  "question": "API nasıl kullanılır?",
  "maxSources": 5  // Kaç kaynak kullanılsın (opsiyonel)
}
```

**Yanıt:**

```json
{
  "success": true,
  "data": {
    "question": "API nasıl kullanılır?",
    "answer": "API'yi kullanmak için...",
    "sources": [
      {
        "index": 1,
        "source": "getting-started.md",
        "file": "getting-started.md",
        "relevanceScore": "0.8543",
        "preview": "API kullanımı için önce..."
      }
    ],
    "metadata": {
      "sourcesUsed": 3,
      "timestamp": "2025-12-03T08:30:00.000Z"
    }
  }
}
```

### İstatistikler

```bash
GET /api/v1/stats
```

### Veritabanını Sıfırla

```bash
DELETE /api/v1/reset
```

Detaylı API dokümantasyonu için: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

## 🔄 Kullanım Akışı

1. **Dokümantasyonları Hazırlayın**: `docs/` klasörüne markdown, JSON veya text dosyalarınızı koyun
2. **Sunucuyu Başlatın**: `npm start`
3. **Dökümanları Yükleyin**: `POST /api/v1/ingest`
4. **Soru Sorun**: `POST /api/v1/query`
5. **Cevap Alın**: Kaynak referanslarıyla birlikte akıllı cevaplar

## 🧪 Test

```bash
# Health check
curl http://localhost:3000/api/v1/health

# Dokümantasyon yükleme
curl -X POST http://localhost:3000/api/v1/ingest

# Test sorusu
curl -X POST http://localhost:3000/api/v1/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Nasıl başlarım?"}'
```

## 📊 Loglama

Loglar `logs/` klasöründe saklanır:

- `application-YYYY-MM-DD.log` - Tüm loglar
- `error-YYYY-MM-DD.log` - Sadece hatalar

Log seviyeleri: `error`, `warn`, `info`, `debug`

## 🛡️ Güvenlik

- ✅ Helmet.js - Security headers
- ✅ CORS yapılandırması
- ✅ Rate limiting (15 dakikada 100 istek)
- ✅ Input validation (Joi)
- ✅ Error sanitization (production'da stack trace gizli)

## 🔧 Sorun Giderme

### Ollama bağlanamıyor

```bash
# Ollama çalışıyor mu kontrol edin
ollama list

# Modeller yüklü mü?
ollama pull llama3.2
ollama pull nomic-embed-text
```

### Port zaten kullanımda

`.env` dosyasında `PORT` değişkenini değiştirin.

### Dokümantasyon bulunamadı

`DOCS_PATH` değişkeninin doğru klasörü gösterdiğinden emin olun.

## 🎯 Performans İpuçları

- **Chunk Size**: Daha küçük chunk'lar daha hassas arama sağlar
- **Chunk Overlap**: Bağlam kaybını önler
- **Max Sources**: Daha fazla kaynak = daha iyi bağlam ama daha yavaş
- **Model Seçimi**: Daha büyük modeller daha iyi ama daha yavaş

## 📝 Geliştirme

```bash
# Development mode (auto-restart)
npm run dev

# Logları izleme
tail -f logs/application-*.log
```

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing`)
3. Commit yapın (`git commit -m 'Add amazing feature'`)
4. Push yapın (`git push origin feature/amazing`)
5. Pull Request açın

## 📄 Lisans

MIT License

## 🙏 Teşekkürler

- [Ollama](https://ollama.ai) - Yerel LLM
- [ChromaDB](https://www.trychroma.com/) - Vector database
- [Express.js](https://expressjs.com/) - Web framework

---

**Sorular veya sorunlar için issue açın!** 🚀
