-- Menghapus semua data dari scripts/dummy-data.sql (database lokal).
-- Pakai: bunx wrangler d1 execute portofolio-db --local --file scripts/dummy-data-remove.sql

-- Tautan & teknologi proyek ikut terhapus (ON DELETE CASCADE).
DELETE FROM projects WHERE slug LIKE '%-dummy';
DELETE FROM credentials WHERE slug LIKE '%-dummy';

DELETE FROM timeline_entries WHERE title IN ('Asisten Laboratorium Basis Data', 'Data Analyst Intern', 'Kompetisi Data Science Nasional');
DELETE FROM skills WHERE name IN ('Statistik', 'Version Control', 'Power BI Lanjutan', 'Excel', 'Looker Studio', 'Airflow', 'dbt', 'Spark', 'Docker', 'FastAPI', 'MLflow', 'NLP', 'Computer Vision', 'Time Series', 'Linux', 'Jaringan Dasar');
DELETE FROM social_links WHERE url LIKE '%username-contoh%' OR url = 'contoh@example.com';

-- Teknologi & kategori dummy hanya dihapus bila sudah tidak dipakai.
DELETE FROM technologies
  WHERE name IN ('SQL', 'Astro', 'Cloudflare', 'Zabbix', 'Linux', 'Grafana', 'XGBoost', 'SciPy', 'Tableau')
    AND id NOT IN (SELECT technology_id FROM project_technologies);
DELETE FROM categories
  WHERE slug IN ('data-analyst', 'data-science', 'web-developer', 'jaringan')
    AND id NOT IN (SELECT category_id FROM projects WHERE category_id IS NOT NULL)
    AND id NOT IN (SELECT category_id FROM credentials WHERE category_id IS NOT NULL);
