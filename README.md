# Smart Ecommerce Platform (Mikroservis Tabanlı Akıllı E-Ticaret)

Konya Teknik Üniversitesi Bilgisayar Mühendisliği Bölümü Bitirme Projesi.

---

## Mimari ve Port Dağılımı

| Servis | Teknoloji | Port | Açıklama |
| :--- | :--- | :--- | :--- |
| **Frontend** | React + TypeScript + Vite | `5173` | Kullanıcı arayüzü (Vitrin, Katalog, Ürün Detay ve Kimlik Doğrulama) |
| **API Gateway** | ASP.NET Core & YARP | `5000` | Tüm dış isteklerin karşılandığı ters proxy (Reverse Proxy) |
| **Auth Service** | ASP.NET Core Web API (JWT) | `5001` | Kullanıcı kaydı, girişi ve JWT token yönetimi |
| **Catalog Service** | ASP.NET Core Web API (MongoDB) | `5002` | Ürün listeleme, arama, filtreleme ve ürün detayı |
| **Basket Service** | ASP.NET Core Web API (Redis) | `5003` | Kullanıcı bazlı dinamik sepet yönetimi |
| **Order Service** | ASP.NET Core Web API (EF Core) | `5004` | Sipariş oluşturma, geçmiş ve iptal işlemleri |
| **PostgreSQL** | Docker (postgres:16) | `5432` | İlişkisel veriler (Kullanıcılar, Siparişler) |
| **MongoDB** | Docker (mongo:7) | `27017` | Esnek ürün kataloğu (Scraper ile çekilen ürünler) |
| **Redis** | Docker (redis:7) | `6379` | Sepet yönetimi ve önbellekleme |

---

## Hızlı Başlangıç

### Tek Komutla Tüm Sistemi Çalıştırma (Docker Compose)
Tüm veritabanları, backend mikroservisleri (`AuthService`, `CatalogService`, `BasketService`, `OrderService`, `ApiGateway`) ve `Frontend` arayüzünü tek seferde derleyip başlatmak için (`infra/.env` dosyanızın hazır olduğundan emin olun):
```bash
cd infra
docker compose up -d --build
```
* Arayüz: [http://localhost:5173/](http://localhost:5173/)
* Durdurmak için: `docker compose down`
* Yalnızca veritabanlarını başlatıp servisleri lokalde manuel çalıştırmak için: `docker compose up -d postgres mongo redis`

---

## Manuel Geliştirme Kurulumu

### 1. Veritabanı ve Altyapıyı Başlatma (Docker)
```bash
cd infra
docker compose up -d postgres mongo redis
```

### 2. AuthService Gizli Ayarlarını Yapılandırma (`dotnet user-secrets`) ve Çalıştırma
Geliştirme ortamında PostgreSQL bağlantı dizesi (`infra/.env.example` içindeki `POSTGRES_USER=ecom` ve `POSTGRES_PASSWORD=change_me` değerleriyle uyumlu) ve JWT gizli anahtarı `dotnet user-secrets` üzerinden okunur. Yeni bir terminalde:
```bash
cd src/Services/AuthService
dotnet user-secrets set "ConnectionStrings:PostgreSQL" "Host=localhost;Port=5432;Database=smart_ecom_auth;Username=ecom;Password=change_me"
dotnet user-secrets set "Jwt:SecretKey" "<YOUR_SECRET_KEY_AT_LEAST_32_CHARS_LONG>"
dotnet run
```
* Tarayıcıdan test arayüzü: [http://localhost:5001/scalar/v1](http://localhost:5001/scalar/v1)

### 3. CatalogService Gizli Ayarlarını Yapılandırma (`dotnet user-secrets`) ve Çalıştırma
`CatalogService`, MongoDB (`infra/.env.example` içindeki `MONGO_USER=ecom` ve `MONGO_PASSWORD=change_me` değerleriyle uyumlu) bağlantı dizesini `dotnet user-secrets` üzerinden okur. Yeni bir terminalde:
```bash
cd src/Services/CatalogService
dotnet user-secrets set "ConnectionStrings:MongoDB" "mongodb://ecom:change_me@localhost:27017/?authSource=admin"
dotnet run
```
* Tarayıcıdan test arayüzü: [http://localhost:5002/scalar/v1](http://localhost:5002/scalar/v1)

### 4. BasketService Gizli Ayarlarını Yapılandırma (`dotnet user-secrets`) ve Çalıştırma
`BasketService`, Redis (`infra/.env.example` içindeki `REDIS_PASSWORD=change_me` değeriyle uyumlu) bağlantı dizesini ve `AuthService` ile aynı `Jwt:SecretKey` değerini `dotnet user-secrets` üzerinden okur. Yeni bir terminalde:
```bash
cd src/Services/BasketService
dotnet user-secrets set "ConnectionStrings:Redis" "localhost:6379,password=change_me"
dotnet user-secrets set "Jwt:SecretKey" "<AUTHSERVICE_ILE_AYNI_JWT_SECRET_KEY>"
dotnet run
```
* Tarayıcıdan test arayüzü: [http://localhost:5003/scalar/v1](http://localhost:5003/scalar/v1)

### 5. OrderService Gizli Ayarlarını Yapılandırma (`dotnet user-secrets`) ve Çalıştırma
`OrderService`, PostgreSQL bağlantı dizesini ve `AuthService` ile aynı `Jwt:SecretKey` değerini `dotnet user-secrets` üzerinden okur. Yeni bir terminalde:
```bash
cd src/Services/OrderService
dotnet user-secrets set "ConnectionStrings:PostgreSQL" "Host=localhost;Port=5432;Database=smart_ecom_orders;Username=ecom;Password=change_me"
dotnet user-secrets set "Jwt:SecretKey" "<AUTHSERVICE_ILE_AYNI_JWT_SECRET_KEY>"
dotnet run
```
* Tarayıcıdan test arayüzü: [http://localhost:5004/scalar/v1](http://localhost:5004/scalar/v1)

### 6. API Gateway'i Çalıştırma
Yeni bir terminalde:
```bash
cd src/Gateways/ApiGateway
dotnet run
```
* Gateway Sağlık Kontrolü: [http://localhost:5000/](http://localhost:5000/)

### 7. Frontend'i Çalıştırma
Yeni bir terminalde:
```bash
cd src/Frontend
npm install
npm run dev
```
* Arayüz: [http://localhost:5173/](http://localhost:5173/)

---

## API Testleri (Gateway Üzerinden)

API Gateway (`http://localhost:5000`), gelen `/api/auth/*` isteklerini `AuthService`'e (`http://localhost:5001`), `/api/products/*` isteklerini `CatalogService`'e (`http://localhost:5002`), `/api/basket/*` isteklerini `BasketService`'e (`http://localhost:5003`), `/api/orders/*` isteklerini ise `OrderService`'e (`http://localhost:5004`) yönlendirir.

### 1. Kayıt Olma (Register)
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Ali İhsan Tosun",
    "email": "ali@example.com",
    "password": "Password123!"
  }'
```

### 2. Giriş Yapma (Login)
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ali@example.com",
    "password": "Password123!"
  }'
```
*Geriye dönen yanıttaki `token` değerini kopyalayın.*

### 3. Yetkili Profil Bilgisini Alma (Authorize / Me)
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <BURAYA_JWT_TOKEN_GELECEK>"
```

### 4. Ürün Kataloğu Sorguları (CatalogService)
```bash
# Ürünleri sayfalı listeleme, arama, filtreleme ve sıralama
curl "http://localhost:5000/api/products?search=samsung&minPrice=10000&sort=price_asc&page=1&pageSize=20"

# Kategorileri ve ürün sayılarını listeleme
curl "http://localhost:5000/api/products/categories"

# Markaları listeleme (isteğe bağlı kategori filtresi ile)
curl "http://localhost:5000/api/products/brands?category=akilli-telefonlar"

# Tek ürün detayı (specs dahil)
curl "http://localhost:5000/api/products/epey:akilli-telefonlar/samsung-galaxy-s24"
```
