-- ============================================================
-- autoportal D1 migration 0052 — backfill brand/model
-- classification & enable standalone trim minisites + dealer edges
-- ============================================================
-- Idempotent pure-data backfill: fills missing JSON attributes
-- using COALESCE without overwriting existing authored fields.

-- 1. Ensure sec_1_identity object exists on vehicle brands & models
UPDATE businesses
   SET custom_data = json_set(
         CASE
           WHEN json_valid(custom_data) AND json_type(custom_data) = 'object' THEN custom_data
           ELSE '{}'
         END,
         '$.sec_1_identity',
         COALESCE(
           CASE
             WHEN json_valid(custom_data) AND json_type(json_extract(custom_data, '$.sec_1_identity')) = 'object'
             THEN json_extract(custom_data, '$.sec_1_identity')
           END,
           json('{}')
         )
       )
 WHERE type_id IN ('vehicle_brand', 'vehicle_model');

-- 2. Backfill brand origin_region, egypt_market_status, brand_tier, local_assembly, distribution_status
UPDATE businesses
   SET custom_data = json_set(
         custom_data,
         '$.sec_1_identity.origin_region',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.origin_region'), ''),
           CASE
             WHEN slug IN (
               'byd','chery','mg','geely','haval','jetour','changan','baic','zeekr',
               'exeed','soueast','deepal','rox','avatr','kaiyi','jac','dongfeng','gac',
               'bestune','forthing','omoda','jaecoo','denza','leapmotor','seres','arcfox',
               'xpeng','nio','neta','lynk-co','ora','tank'
             ) THEN 'China'
             WHEN slug IN (
               'mercedes-benz','bmw','audi','volkswagen','skoda','renault','peugeot',
               'opel','fiat','citroen','seat','cupra','volvo','land-rover','porsche',
               'mini','alfa-romeo','maserati','jaguar','dacia'
             ) THEN 'Europe'
             WHEN slug IN (
               'toyota','nissan','mitsubishi','suzuki','honda','mazda','lexus',
               'subaru','isuzu','infiniti'
             ) THEN 'Japan'
             WHEN slug IN ('hyundai','kia','ssangyong','kgm','genesis') THEN 'South Korea'
             WHEN slug IN ('chevrolet','ford','jeep','gmc','cadillac','dodge','ram','tesla') THEN 'USA'
             ELSE 'Other'
           END
         ),
         '$.sec_1_identity.egypt_market_status',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.egypt_market_status'), ''),
           CASE
             WHEN slug IN (
               'toyota','hyundai','kia','nissan','chevrolet','renault','peugeot',
               'mercedes-benz','bmw','audi','skoda','volkswagen','mitsubishi',
               'suzuki','opel','fiat','citroen','isuzu'
             ) THEN 'established_leader'
             WHEN slug IN (
               'zeekr','exeed','soueast','deepal','rox','avatr','kaiyi','bestune',
               'forthing','omoda','jaecoo','denza','leapmotor','seres','arcfox',
               'xpeng','neta','lynk-co','ora','tank','tesla'
             ) THEN 'new_entrant'
             WHEN slug IN (
               'mg','chery','byd','geely','haval','jetour','changan','baic','cupra',
               'seat','volvo','lexus','land-rover','porsche','mazda','honda',
               'subaru','ssangyong','kgm','jeep','ford','jac','dongfeng','gac'
             ) THEN 'competing_challenger'
             ELSE 'competing_challenger'
           END
         ),
         '$.sec_1_identity.brand_tier',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.brand_tier'), ''),
           CASE
             WHEN slug IN ('mercedes-benz','bmw','audi','lexus','land-rover','porsche','maserati','jaguar','cadillac') THEN 'luxury'
             WHEN slug IN ('byd','zeekr','deepal','avatr','tesla','xpeng','nio','neta','seres','arcfox','leapmotor') THEN 'ev_specialist'
             WHEN slug IN ('volvo','cupra','exeed','mini','alfa-romeo','infiniti','genesis','lynk-co','rox','denza','jaecoo') THEN 'near_premium'
             ELSE 'mainstream'
           END
         ),
         '$.sec_1_identity.local_assembly',
         COALESCE(
           json_extract(custom_data, '$.sec_1_identity.local_assembly'),
           CASE
             WHEN slug IN ('chevrolet','nissan','hyundai','chery','geely','mg','byd','proton','jac','baic') THEN 1
             ELSE 0
           END
         ),
         '$.sec_1_identity.distribution_status',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.distribution_status'), ''),
           'official_exclusive_agent'
         )
       )
 WHERE type_id = 'vehicle_brand';

-- 3. Backfill vehicle_model vehicle_category and body_type from legacy category field
UPDATE businesses
   SET custom_data = json_set(
         custom_data,
         '$.sec_1_identity.vehicle_category',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.vehicle_category'), ''),
           CASE lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), ''))
             WHEN 'motorcycle' THEN 'motorcycle'
             WHEN 'scooter' THEN 'scooter'
             WHEN 'commercial' THEN 'commercial'
             WHEN 'commercial van' THEN 'commercial'
             ELSE 'car'
           END
         ),
         '$.sec_1_identity.body_type',
         COALESCE(
           NULLIF(json_extract(custom_data, '$.sec_1_identity.body_type'), ''),
           CASE
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) IN ('motorcycle','scooter') THEN NULL
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%pickup%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%truck%' THEN 'Pickup'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%van%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%commercial%' THEN 'Commercial Van'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%mpv%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%minivan%' THEN 'MPV'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%crossover%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%cuv%' THEN 'Crossover'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%suv%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%off-road%' THEN 'SUV'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%hatchback%' THEN 'Hatchback'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%coupe%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%fastback%' THEN 'Coupe'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%convertible%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%cabrio%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%roadster%' THEN 'Convertible'
             WHEN lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%wagon%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%touring%'
               OR lower(COALESCE(json_extract(custom_data, '$.sec_1_identity.category'), '')) LIKE '%estate%' THEN 'Wagon'
             ELSE 'Sedan'
           END
         )
       )
 WHERE type_id = 'vehicle_model';

-- 4. Enable standalone trim minisites and inherit model sold_by dealer links
UPDATE businesses
   SET minisite_mode = 'standalone'
 WHERE type_id = 'vehicle_trim'
   AND slug IS NOT NULL
   AND slug <> ''
   AND (minisite_mode IS NULL OR minisite_mode = '' OR minisite_mode = 'embedded');

INSERT OR IGNORE INTO business_relationships (id, from_business_id, to_business_id, relation_type, is_primary, role_data, created_at)
SELECT
  'rel_trim_sold_' || t.id || '_' || br.to_business_id,
  t.id,
  br.to_business_id,
  'sold_by',
  br.is_primary,
  br.role_data,
  CURRENT_TIMESTAMP
FROM businesses t
JOIN business_relationships br
  ON br.from_business_id = t.parent_business_id
 AND br.relation_type = 'sold_by'
WHERE t.type_id = 'vehicle_trim';
