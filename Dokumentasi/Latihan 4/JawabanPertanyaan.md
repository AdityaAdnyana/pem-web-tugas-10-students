# Pesan Error Yang Muncul Ketika Belum Memasang CORS di Backend
Access to fetch at 'http://localhost:3001/students' from origin 'http://localhost:5173' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.

# DELETE dan Request OPTIONS di tab Network:
![alt text](DELETE.png)
![alt text](OPTIONS.png)

# Mengapa request yang sama berhasil di REST client, tetapi gagal di browser sebelum CORS dipasang?
- Same-Origin Policy (SOP) dan pengecekan CORS adalah mekanisme keamanan yang hanya dijalankan oleh browser bukan oleh server atau protokol HTTP itu sendiri.
- Halaman di http://localhost:5173 dan API di http://localhost:3001 dianggap berbeda origin karena nomor port berbeda (5173 ≠ 3001). Tanpa header izin Access-Control-Allow-Origin dari backend, browser memblokir JavaScript frontend membaca responsnya.
- Sebaliknya, REST client (Postman) bukan browser dan tidak menerapkan Same-Origin Policy, sehingga request langsung berhasil tanpa CORS.