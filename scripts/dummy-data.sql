-- Data dummy untuk mencoba tampilan dengan konten yang lebih banyak (hanya untuk database lokal).
-- Pasang : bunx wrangler d1 execute portofolio-db --local --file scripts/dummy-data.sql
-- Hapus  : bunx wrangler d1 execute portofolio-db --local --file scripts/dummy-data-remove.sql
-- Semua proyek & sertifikat dummy memakai slug berakhiran "-dummy".
-- Satu INSERT per baris: D1 membatasi jumlah baris per VALUES/UNION.

-- Kategori umum
INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES ('Data Analyst', 'data-analyst', 10);
INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES ('Data Science', 'data-science', 11);
INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES ('Web Developer', 'web-developer', 12);
INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES ('Jaringan', 'jaringan', 13);

-- Teknologi tambahan (tidak tampil di marquee)
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('SQL', 'sql', NULL, 0, 50);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Astro', 'astro', 'astro/astro-original.svg', 0, 51);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Cloudflare', 'cloudflare', 'cloudflare/cloudflare-original.svg', 0, 52);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Zabbix', 'zabbix', NULL, 0, 53);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Linux', 'linux', 'linux/linux-original.svg', 0, 54);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Grafana', 'grafana', 'grafana/grafana-original.svg', 0, 55);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('XGBoost', 'xgboost', NULL, 0, 56);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('SciPy', 'scipy', NULL, 0, 57);
INSERT OR IGNORE INTO technologies (name, slug, devicon, show_in_marquee, sort_order) VALUES ('Tableau', 'tableau', NULL, 0, 58);

-- Proyek
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('dashboard-penjualan-retail-dummy', 'Dashboard Kinerja Penjualan Retail',
    (SELECT id FROM categories WHERE slug = 'data-analyst'),
    'Dashboard interaktif untuk memantau omzet, margin, dan stok 40 cabang secara harian.',
    'Pemodelan data, desain dashboard, dan definisi KPI bersama tim sales.',
    'Star schema di SQL + visualisasi Power BI dengan drill-down per cabang.',
    '## Latar belakang' || char(10) || char(10) || 'Laporan penjualan sebelumnya dibuat manual di spreadsheet dan baru tersedia H+3.' || char(10) || char(10) || '## Yang saya kerjakan' || char(10) || char(10) || '- Menyusun **star schema** dari data transaksi POS' || char(10) || '- Membuat 12 KPI utama (omzet, margin, sell-through, dll.)' || char(10) || '- Mendesain dashboard dengan drill-down cabang → kategori → SKU' || char(10) || char(10) || '## Hasil' || char(10) || char(10) || 'Laporan tersedia setiap pagi pukul 07.00 dan waktu rekap manual berkurang sekitar 10 jam per minggu.',
    'forecast', 'published', 1, 3, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('segmentasi-pelanggan-dummy', 'Segmentasi Pelanggan dengan K-Means',
    (SELECT id FROM categories WHERE slug = 'data-science'),
    'Mengelompokkan 25 ribu pelanggan e-commerce berdasarkan perilaku belanja untuk kampanye yang lebih tepat sasaran.',
    'Eksplorasi data, feature engineering RFM, dan evaluasi jumlah klaster.',
    'RFM + K-Means, dievaluasi dengan elbow method dan silhouette score.',
    '## Masalah' || char(10) || char(10) || 'Semua pelanggan menerima promo yang sama sehingga biaya kampanye tinggi.' || char(10) || char(10) || '## Pendekatan' || char(10) || char(10) || '1. Menghitung Recency, Frequency, Monetary per pelanggan' || char(10) || '2. Normalisasi dan reduksi outlier' || char(10) || '3. K-Means dengan k = 2–10, memilih **k = 5** berdasarkan silhouette' || char(10) || char(10) || '## Temuan' || char(10) || char(10) || '| Segmen | Porsi | Ciri |' || char(10) || '| --- | --- | --- |' || char(10) || '| Loyal | 18% | Sering belanja, nilai tinggi |' || char(10) || '| Berisiko | 22% | Lama tidak belanja |' || char(10) || '| Baru | 30% | Baru 1–2 transaksi |',
    'sentiment', 'published', 1, 4, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('website-portofolio-astro-dummy', 'Website Portofolio dengan Astro & D1',
    (SELECT id FROM categories WHERE slug = 'web-developer'),
    'Portofolio pribadi dengan CMS admin buatan sendiri yang berjalan gratis di Cloudflare Workers.',
    'Arsitektur, implementasi frontend & API, serta deployment.',
    'Astro SSR + React islands, Hono API, Drizzle ORM di atas Cloudflare D1.',
    'Situs ini sendiri. Konten proyek, sertifikat, dan timeline dikelola dari dashboard admin tanpa deploy ulang.',
    'telemetry', 'published', 1, 5, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('monitoring-jaringan-zabbix-dummy', 'Monitoring Jaringan Kantor dengan Zabbix',
    (SELECT id FROM categories WHERE slug = 'jaringan'),
    'Memantau uptime, bandwidth, dan suhu 60 perangkat jaringan dengan notifikasi otomatis ke Telegram.',
    'Instalasi server, template monitoring, dan dashboard.',
    'Zabbix + SNMP, visualisasi di Grafana, alert via bot Telegram.',
    NULL,
    'telemetry', 'published', 1, 6, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('prediksi-churn-telco-dummy', 'Prediksi Churn Pelanggan Telco',
    (SELECT id FROM categories WHERE slug = 'data-science'),
    'Model klasifikasi untuk memprediksi pelanggan yang berpotensi berhenti berlangganan dalam 3 bulan.',
    'Pembersihan data, pemodelan, dan interpretasi fitur.',
    'XGBoost dengan penanganan imbalance (SMOTE) dan SHAP untuk interpretasi.',
    'Model mencapai **ROC-AUC 0,86** pada data uji. Fitur paling berpengaruh: lama berlangganan, jenis kontrak, dan biaya bulanan.',
    'forecast', 'published', 0, 7, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO projects (slug, title, category_id, problem, contribution, approach, case_study_md, preview_kind, status, is_featured, sort_order, published_at, created_at, updated_at) VALUES ('ab-testing-email-dummy', 'Analisis A/B Testing Kampanye Email',
    (SELECT id FROM categories WHERE slug = 'data-analyst'),
    'Menguji dua versi subjek email untuk meningkatkan open rate kampanye bulanan.',
    'Desain eksperimen, uji statistik, dan rekomendasi.',
    'Uji proporsi dua sampel (z-test) dengan perhitungan ukuran sampel minimum.',
    NULL,
    'sentiment', 'published', 0, 8, (unixepoch() * 1000), (unixepoch() * 1000), (unixepoch() * 1000));

-- Teknologi per proyek
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'dashboard-penjualan-retail-dummy'), (SELECT id FROM technologies WHERE name = 'Power BI'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'dashboard-penjualan-retail-dummy'), (SELECT id FROM technologies WHERE name = 'SQL'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'dashboard-penjualan-retail-dummy'), (SELECT id FROM technologies WHERE name = 'Python'), 2);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), (SELECT id FROM technologies WHERE name = 'Python'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), (SELECT id FROM technologies WHERE name = 'Scikit-Learn'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), (SELECT id FROM technologies WHERE name = 'Pandas'), 2);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'website-portofolio-astro-dummy'), (SELECT id FROM technologies WHERE name = 'Astro'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'website-portofolio-astro-dummy'), (SELECT id FROM technologies WHERE name = 'TypeScript'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'website-portofolio-astro-dummy'), (SELECT id FROM technologies WHERE name = 'Cloudflare'), 2);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'monitoring-jaringan-zabbix-dummy'), (SELECT id FROM technologies WHERE name = 'Zabbix'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'monitoring-jaringan-zabbix-dummy'), (SELECT id FROM technologies WHERE name = 'Linux'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'monitoring-jaringan-zabbix-dummy'), (SELECT id FROM technologies WHERE name = 'Grafana'), 2);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'prediksi-churn-telco-dummy'), (SELECT id FROM technologies WHERE name = 'XGBoost'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'prediksi-churn-telco-dummy'), (SELECT id FROM technologies WHERE name = 'Python'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'prediksi-churn-telco-dummy'), (SELECT id FROM technologies WHERE name = 'SQL'), 2);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'ab-testing-email-dummy'), (SELECT id FROM technologies WHERE name = 'Python'), 0);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'ab-testing-email-dummy'), (SELECT id FROM technologies WHERE name = 'SciPy'), 1);
INSERT OR IGNORE INTO project_technologies (project_id, technology_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'ab-testing-email-dummy'), (SELECT id FROM technologies WHERE name = 'Tableau'), 2);

-- Tautan proyek (termasuk video YouTube untuk mencoba lite embed)
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'dashboard-penjualan-retail-dummy'), 'repo', 'Source code', 'https://github.com/username-contoh/retail-dashboard', NULL, 0);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'dashboard-penjualan-retail-dummy'), 'demo', 'Live demo', 'https://example.com/retail-dashboard', NULL, 1);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), 'repo', 'Notebook', 'https://github.com/username-contoh/customer-segmentation', NULL, 0);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), 'video', 'Video presentasi', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'aqz-KE-bpKQ', 1);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'segmentasi-pelanggan-dummy'), 'slides', 'Slide presentasi', 'https://example.com/slides/segmentation', NULL, 2);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'website-portofolio-astro-dummy'), 'repo', 'Source code', 'https://github.com/username-contoh/portofolio', NULL, 0);
INSERT INTO project_links (project_id, type, label, url, youtube_id, sort_order) VALUES ((SELECT id FROM projects WHERE slug = 'prediksi-churn-telco-dummy'), 'paper', 'Laporan lengkap', 'https://example.com/churn-report.pdf', NULL, 0);

-- Sertifikat
INSERT INTO credentials (slug, title, issuer, category_id, issued_year, credential_url, summary, skills, status, sort_order, created_at, updated_at) VALUES ('power-bi-data-analyst-dummy', 'Microsoft Certified: Power BI Data Analyst Associate', 'Microsoft',
    (SELECT id FROM categories WHERE slug = 'data-analyst'), 2024, 'https://example.com/verify/pl-300',
    'Menyiapkan, memodelkan, dan memvisualisasikan data dengan Power BI, termasuk DAX, row-level security, dan publikasi laporan.',
    '["Power BI","DAX","Data Modeling","Power Query"]', 'published', 10, (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO credentials (slug, title, issuer, category_id, issued_year, credential_url, summary, skills, status, sort_order, created_at, updated_at) VALUES ('ibm-data-science-dummy', 'IBM Data Science Professional Certificate', 'IBM · Coursera',
    (SELECT id FROM categories WHERE slug = 'data-science'), 2023, 'https://example.com/verify/ibm-ds',
    'Rangkaian 10 kursus: metodologi data science, Python, SQL, visualisasi, hingga machine learning dan capstone project.',
    '["Python","SQL","Machine Learning","Pandas","Jupyter","Data Visualization"]', 'published', 11, (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO credentials (slug, title, issuer, category_id, issued_year, credential_url, summary, skills, status, sort_order, created_at, updated_at) VALUES ('ccna-intro-networks-dummy', 'CCNA: Introduction to Networks', 'Cisco Networking Academy',
    (SELECT id FROM categories WHERE slug = 'jaringan'), 2022, 'https://example.com/verify/ccna-itn',
    'Dasar jaringan komputer: model OSI, IPv4/IPv6 addressing, subnetting, Ethernet, dan konfigurasi dasar switch & router.',
    '["Subnetting","Routing","Switching","Cisco IOS"]', 'published', 12, (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO credentials (slug, title, issuer, category_id, issued_year, credential_url, summary, skills, status, sort_order, created_at, updated_at) VALUES ('dicoding-react-dummy', 'Belajar Membuat Aplikasi Web dengan React', 'Dicoding Indonesia',
    (SELECT id FROM categories WHERE slug = 'web-developer'), 2024, 'https://example.com/verify/dicoding-react',
    'Membangun SPA dengan React: komponen, state, hooks, routing, dan konsumsi REST API.',
    '["React","JavaScript","Hooks","REST API"]', 'published', 13, (unixepoch() * 1000), (unixepoch() * 1000));
INSERT INTO credentials (slug, title, issuer, category_id, issued_year, credential_url, summary, skills, status, sort_order, created_at, updated_at) VALUES ('google-advanced-analytics-dummy', 'Google Advanced Data Analytics', 'Google',
    (SELECT id FROM categories WHERE slug = 'data-analyst'), 2025, NULL, NULL,
    '["Statistics","Regression","Python"]', 'published', 14, (unixepoch() * 1000), (unixepoch() * 1000));

-- Milestone tambahan (disisipkan sebelum "Fokus saat ini")
INSERT INTO timeline_entries (label, title, place, description, details, tags, sort_order) VALUES ('Organisasi', 'Asisten Laboratorium Basis Data', 'Universitas Teknologi Yogyakarta',
    'Mendampingi praktikum SQL dan perancangan basis data untuk lebih dari 120 mahasiswa per semester.',
    '- Menyusun modul praktikum **SQL dasar hingga lanjut**' || char(10) || '- Menilai tugas dan memberi umpan balik mingguan' || char(10) || '- Membuat bank soal ujian praktikum',
    '["SQL","Basis Data","Mengajar"]', 1);
INSERT INTO timeline_entries (label, title, place, description, details, tags, sort_order) VALUES ('Pengalaman', 'Data Analyst Intern', 'PT Contoh Analitika Nusantara',
    'Membangun laporan penjualan otomatis dan analisis tren produk untuk tim komersial selama enam bulan magang.',
    '## Tanggung jawab' || char(10) || char(10) || '- Membersihkan dan menggabungkan data transaksi dari 3 sistem berbeda' || char(10) || '- Membuat dashboard Power BI untuk 40 cabang' || char(10) || '- Menyajikan insight mingguan ke manajer area' || char(10) || char(10) || '## Hasil' || char(10) || char(10) || 'Waktu penyusunan laporan turun dari 2 hari menjadi otomatis setiap pagi.',
    '["Power BI","SQL","Python","Dashboard"]', 1);
INSERT INTO timeline_entries (label, title, place, description, details, tags, sort_order) VALUES ('Proyek', 'Kompetisi Data Science Nasional', 'Finalis · Hackathon Contoh 2024',
    'Bersama tim membuat model prediksi permintaan produk dan masuk 10 besar dari 180 tim.',
    '- Peran: **feature engineering** dan validasi model' || char(10) || '- Model: LightGBM dengan fitur kalender dan promo' || char(10) || '- Skor akhir: RMSE 12% lebih baik dari baseline',
    '["Forecasting","LightGBM","Teamwork"]', 1);

-- Skill tambahan
INSERT INTO skills (name, detail, sort_order) VALUES ('Statistik', 'Uji hipotesis, A/B testing, regresi', 20);
INSERT INTO skills (name, detail, sort_order) VALUES ('Version Control', 'Git, GitHub, code review', 21);

-- Skill tambahan supaya Toolkit lebih dari 20 (mencoba tombol "Tampilkan semua")
INSERT INTO skills (name, detail, sort_order) VALUES ('Power BI Lanjutan', 'DAX, Power Query, RLS', 30);
INSERT INTO skills (name, detail, sort_order) VALUES ('Excel', 'Pivot, Power Pivot, VBA dasar', 31);
INSERT INTO skills (name, detail, sort_order) VALUES ('Looker Studio', 'Dashboard marketing', 32);
INSERT INTO skills (name, detail, sort_order) VALUES ('Airflow', 'Orkestrasi pipeline ETL', 33);
INSERT INTO skills (name, detail, sort_order) VALUES ('dbt', 'Transformasi & dokumentasi model data', 34);
INSERT INTO skills (name, detail, sort_order) VALUES ('Spark', 'PySpark untuk data besar', 35);
INSERT INTO skills (name, detail, sort_order) VALUES ('Docker', 'Kontainer untuk notebook & API', 36);
INSERT INTO skills (name, detail, sort_order) VALUES ('FastAPI', 'Deploy model sebagai API', 37);
INSERT INTO skills (name, detail, sort_order) VALUES ('MLflow', 'Tracking eksperimen model', 38);
INSERT INTO skills (name, detail, sort_order) VALUES ('NLP', 'Tokenisasi, TF-IDF, transformer', 39);
INSERT INTO skills (name, detail, sort_order) VALUES ('Computer Vision', 'OpenCV, CNN dasar', 40);
INSERT INTO skills (name, detail, sort_order) VALUES ('Time Series', 'ARIMA, Prophet, LSTM', 41);
INSERT INTO skills (name, detail, sort_order) VALUES ('Linux', 'Bash, cron, SSH', 42);
INSERT INTO skills (name, detail, sort_order) VALUES ('Jaringan Dasar', 'TCP/IP, subnetting, Mikrotik', 43);

-- Tautan sosial contoh
INSERT OR IGNORE INTO social_links (platform, label, detail, url, show_in_hero, show_in_footer, sort_order) VALUES ('github', 'GitHub', 'Kode & eksperimen', 'https://github.com/username-contoh', 1, 1, 0);
INSERT OR IGNORE INTO social_links (platform, label, detail, url, show_in_hero, show_in_footer, sort_order) VALUES ('linkedin', 'LinkedIn', 'Profil profesional', 'https://www.linkedin.com/in/username-contoh', 1, 1, 1);
INSERT OR IGNORE INTO social_links (platform, label, detail, url, show_in_hero, show_in_footer, sort_order) VALUES ('email', 'Email', 'Kirim pesan', 'contoh@example.com', 1, 1, 2);
