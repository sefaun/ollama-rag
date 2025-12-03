# API Documentation

Detaylı API endpoint dokümantasyonu ve kullanım örnekleri.

## Base URL

```
http://localhost:3000/api/v1
```

## Authentication

Şu anda authentication gerektirmemektedir. Production kullanımı için authentication eklemeniz önerilir.

## Response Format

Tüm API yanıtları aşağıdaki standart formattadır:

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "statusCode": 400,
    "details": { ... }  // Optional
  }
}
```

---

## Endpoints

### 1. Health Check

Sistem sağlığını kontrol eder.

**Endpoint:** `GET /api/v1/health`

**Response:**

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-12-03T08:30:00.000Z",
    "responseTime": "45ms",
    "services": {
      "ollama": {
        "connected": true,
        "models": ["llama3.2", "nomic-embed-text"],
        "hasRequiredLLM": true,
        "hasRequiredEmbedding": true,
        "requiredLLM": "llama3.2",
        "requiredEmbedding": "nomic-embed-text"
      },
      "vectorStore": {
        "status": "healthy",
        "collectionName": "documentation",
        "documentCount": 150,
        "embeddingModel": "nomic-embed-text"
      }
    },
    "config": {
      "model": "llama3.2",
      "embeddingModel": "nomic-embed-text",
      "environment": "development"
    }
  }
}
```

**cURL Example:**

```bash
curl http://localhost:3000/api/v1/health
```

**JavaScript Example:**

```javascript
const response = await fetch("http://localhost:3000/api/v1/health");
const data = await response.json();
console.log(data);
```

---

### 2. Ingest Documents

Dokümantasyonları yükler ve vector store'a ekler.

**Endpoint:** `POST /api/v1/ingest`

**Request Body:**

```json
{
  "clearExisting": false // Optional: Mevcut dökümanları temizle
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "documentsAdded": 45,
    "collectionName": "documentation",
    "totalDocumentsInStore": 150,
    "chunksProcessed": 45
  },
  "message": "Documents ingested successfully"
}
```

**cURL Example:**

```bash
# Basit kullanım
curl -X POST http://localhost:3000/api/v1/ingest

# Mevcut dökümanları temizleyerek
curl -X POST http://localhost:3000/api/v1/ingest \
  -H "Content-Type: application/json" \
  -d '{"clearExisting": true}'
```

**JavaScript Example:**

```javascript
const response = await fetch("http://localhost:3000/api/v1/ingest", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    clearExisting: false,
  }),
});

const data = await response.json();
console.log(`Ingested ${data.data.documentsAdded} documents`);
```

---

### 3. Query (Ask Question)

Dokümantasyon hakkında soru sorar ve RAG pipeline ile cevap alır.

**Endpoint:** `POST /api/v1/query`

**Request Body:**

```json
{
  "question": "API nasıl kullanılır?",
  "maxSources": 5 // Optional: Kaç kaynak kullanılacak (default: 5)
}
```

**Validation:**

- `question`: Required, 3-1000 karakter arası
- `maxSources`: Optional, 1-10 arası integer

**Response:**

```json
{
  "success": true,
  "data": {
    "question": "API nasıl kullanılır?",
    "answer": "API'yi kullanmak için öncelikle Ollama'yı yüklemeniz ve gerekli modelleri indirmeniz gerekmektedir. Ardından npm install ile bağımlılıkları yükleyip npm start ile sunucuyu başlatabilirsiniz. POST /api/v1/ingest endpoint'i ile dokümantasyonlarınızı yükledikten sonra POST /api/v1/query endpoint'ine soru gönderebilirsiniz.",
    "sources": [
      {
        "index": 1,
        "source": "getting-started.md",
        "file": "getting-started.md",
        "relevanceScore": "0.8543",
        "preview": "API kullanımı için önce Ollama yüklenmeli..."
      },
      {
        "index": 2,
        "source": "how-to-get-token.md",
        "file": "how-to-get-token.md",
        "relevanceScore": "0.7234",
        "preview": "Token almak için şu adımları izleyin..."
      }
    ],
    "metadata": {
      "sourcesUsed": 2,
      "timestamp": "2025-12-03T08:35:00.000Z"
    }
  }
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/v1/query \
  -H "Content-Type: application/json" \
  -d '{
    "question": "How do I get started?",
    "maxSources": 3
  }'
```

**JavaScript Example:**

```javascript
async function askQuestion(question) {
  const response = await fetch("http://localhost:3000/api/v1/query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question,
      maxSources: 5,
    }),
  });

  const data = await response.json();

  if (data.success) {
    console.log("Answer:", data.data.answer);
    console.log("Sources:", data.data.sources.length);
  }

  return data;
}

// Kullanım
askQuestion("API nasıl kullanılır?");
```

---

### 4. Get Statistics

Sistem istatistiklerini getirir.

**Endpoint:** `GET /api/v1/stats`

**Response:**

```json
{
  "success": true,
  "data": {
    "vectorStore": {
      "collectionName": "documentation",
      "documentCount": 150,
      "embeddingModel": "nomic-embed-text"
    },
    "config": {
      "chunkSize": 1000,
      "chunkOverlap": 200,
      "maxRetrievalResults": 5
    }
  }
}
```

**cURL Example:**

```bash
curl http://localhost:3000/api/v1/stats
```

---

### 5. Get Ingestion Statistics

Dokümantasyon ve ingestion istatistiklerini getirir.

**Endpoint:** `GET /api/v1/ingest/stats`

**Response:**

```json
{
  "success": true,
  "data": {
    "files": {
      "totalFiles": 10,
      "filesByType": {
        ".md": 8,
        ".json": 1,
        ".txt": 1
      }
    },
    "vectorStore": {
      "collectionName": "documentation",
      "documentCount": 150,
      "embeddingModel": "nomic-embed-text"
    }
  }
}
```

**cURL Example:**

```bash
curl http://localhost:3000/api/v1/ingest/stats
```

---

### 6. Reset Vector Store

Vector store'u tamamen temizler. **DİKKAT: Bu işlem geri alınamaz!**

**Endpoint:** `DELETE /api/v1/reset`

**Response:**

```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Vector store cleared"
  },
  "message": "Vector store has been reset successfully"
}
```

**cURL Example:**

```bash
curl -X DELETE http://localhost:3000/api/v1/reset
```

---

## Error Codes

| Status Code | Meaning                                                    |
| ----------- | ---------------------------------------------------------- |
| 200         | Success                                                    |
| 400         | Bad Request - Validation error                             |
| 404         | Not Found                                                  |
| 429         | Too Many Requests - Rate limit exceeded                    |
| 500         | Internal Server Error                                      |
| 503         | Service Unavailable - Ollama veya ChromaDB bağlantı hatası |

## Rate Limiting

- **Window:** 15 dakika
- **Max Requests:** 100 istek / IP
- **Response:** 429 Too Many Requests

Rate limit aşıldığında:

```json
{
  "success": false,
  "error": {
    "message": "Too many requests, please try again later.",
    "statusCode": 429
  }
}
```

## Common Error Examples

### Validation Error

```json
{
  "success": false,
  "error": {
    "message": "\"question\" is required",
    "statusCode": 400
  }
}
```

### Ollama Connection Error

```json
{
  "success": false,
  "error": {
    "message": "Failed to connect to Ollama at http://localhost:11434",
    "statusCode": 503
  }
}
```

---

## Complete Example Flow

```javascript
// 1. Health check
const health = await fetch("http://localhost:3000/api/v1/health");
console.log("System healthy:", (await health.json()).data.status === "healthy");

// 2. Ingest documents
const ingest = await fetch("http://localhost:3000/api/v1/ingest", {
  method: "POST",
});
const ingestData = await ingest.json();
console.log(`Ingested ${ingestData.data.documentsAdded} documents`);

// 3. Ask a question
const query = await fetch("http://localhost:3000/api/v1/query", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    question: "How do I get started?",
  }),
});
const queryData = await query.json();
console.log("Answer:", queryData.data.answer);
console.log("Sources:", queryData.data.sources);

// 4. Get stats
const stats = await fetch("http://localhost:3000/api/v1/stats");
const statsData = await stats.json();
console.log("Documents in store:", statsData.data.vectorStore.documentCount);
```

---

## Tips & Best Practices

1. **Always check health before operations**

   ```bash
   curl http://localhost:3000/api/v1/health | jq '.data.status'
   ```

2. **Ingest once, query many times**

   - Ingestion yavaş bir işlemdir
   - Dökümanlar değişmedikçe tekrar yüklemeye gerek yok

3. **Use appropriate maxSources**

   - Az kaynak (1-2): Hızlı ama eksik olabilir
   - Çok kaynak (8-10): Yavaş ama kapsamlı

4. **Monitor logs**

   ```bash
   tail -f logs/application-*.log
   ```

5. **Handle errors gracefully**
   ```javascript
   try {
     const response = await fetch('/api/v1/query', {...});
     if (!response.ok) {
       const error = await response.json();
       console.error('API Error:', error.error.message);
     }
   } catch (error) {
     console.error('Network Error:', error);
   }
   ```

---

**Created with ❤️ using Ollama, ChromaDB, and Express.js**
