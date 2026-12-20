-- RouteAware Local MySQL 8.0 Star Schema
-- Additive schema matching etl/load_to_tidb.py column names and relationships.
-- Safe to run multiple times (CREATE DATABASE IF NOT EXISTS / CREATE TABLE IF NOT EXISTS).

CREATE DATABASE IF NOT EXISTS routeaware
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE routeaware;

CREATE TABLE IF NOT EXISTS DimLocation (
  location_id VARCHAR(16) NOT NULL,
  location_name VARCHAR(120) NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  PRIMARY KEY (location_id),
  UNIQUE KEY uq_dimlocation_name (location_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS DimRoute (
  route_id VARCHAR(16) NOT NULL,
  route_name VARCHAR(160) NOT NULL,
  origin_name VARCHAR(120) NOT NULL,
  destination_name VARCHAR(120) NOT NULL,
  distance_km DOUBLE NOT NULL,
  estimated_duration_hours DOUBLE NOT NULL,
  routing_profile VARCHAR(64) NOT NULL,
  PRIMARY KEY (route_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS DimSource (
  source_id INT NOT NULL AUTO_INCREMENT,
  source_name VARCHAR(160) NOT NULL,
  source_type VARCHAR(100) NOT NULL,
  PRIMARY KEY (source_id),
  UNIQUE KEY uq_dimsource_name (source_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS DimDisruptionType (
  disruption_type_id INT NOT NULL AUTO_INCREMENT,
  disruption_type VARCHAR(100) NOT NULL,
  PRIMARY KEY (disruption_type_id),
  UNIQUE KEY uq_dimdisruptiontype_name (disruption_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS DimDate (
  date_id INT NOT NULL,
  full_date DATE NOT NULL,
  day TINYINT NOT NULL,
  month TINYINT NOT NULL,
  month_name VARCHAR(20) NOT NULL,
  quarter TINYINT NOT NULL,
  year SMALLINT NOT NULL,
  season VARCHAR(20) NOT NULL,
  PRIMARY KEY (date_id),
  KEY idx_dimdate_year_month (year, month),
  KEY idx_dimdate_season (season)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS FactWeatherDaily (
  weather_id BIGINT NOT NULL AUTO_INCREMENT,
  date_id INT NOT NULL,
  location_id VARCHAR(16) NOT NULL,
  source_id INT NOT NULL,
  temperature_max DOUBLE NULL,
  temperature_min DOUBLE NULL,
  precipitation_mm DOUBLE NULL,
  snowfall_cm DOUBLE NULL,
  wind_speed_max_kmh DOUBLE NULL,
  PRIMARY KEY (weather_id),
  UNIQUE KEY uq_weather_date_loc (date_id, location_id),
  KEY idx_weather_loc (location_id),
  KEY idx_weather_source (source_id),
  CONSTRAINT fk_weather_date FOREIGN KEY (date_id) REFERENCES DimDate (date_id),
  CONSTRAINT fk_weather_location FOREIGN KEY (location_id) REFERENCES DimLocation (location_id),
  CONSTRAINT fk_weather_source FOREIGN KEY (source_id) REFERENCES DimSource (source_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS FactDisruption (
  event_id VARCHAR(32) NOT NULL,
  route_id VARCHAR(16) NOT NULL,
  location_id VARCHAR(16) NOT NULL,
  start_date_id INT NOT NULL,
  end_date_id INT NOT NULL,
  disruption_type_id INT NOT NULL,
  source_id INT NOT NULL,
  severity VARCHAR(32) NULL,
  road_status VARCHAR(48) NULL,
  duration_hours INT NULL,
  description TEXT NULL,
  is_synthetic TINYINT(1) NOT NULL DEFAULT 1,
  generation_method VARCHAR(160) NULL,
  PRIMARY KEY (event_id),
  KEY idx_disruption_route (route_id),
  KEY idx_disruption_loc (location_id),
  KEY idx_disruption_start (start_date_id),
  KEY idx_disruption_type (disruption_type_id),
  CONSTRAINT fk_disruption_route FOREIGN KEY (route_id) REFERENCES DimRoute (route_id),
  CONSTRAINT fk_disruption_location FOREIGN KEY (location_id) REFERENCES DimLocation (location_id),
  CONSTRAINT fk_disruption_start_date FOREIGN KEY (start_date_id) REFERENCES DimDate (date_id),
  CONSTRAINT fk_disruption_end_date FOREIGN KEY (end_date_id) REFERENCES DimDate (date_id),
  CONSTRAINT fk_disruption_type FOREIGN KEY (disruption_type_id) REFERENCES DimDisruptionType (disruption_type_id),
  CONSTRAINT fk_disruption_source FOREIGN KEY (source_id) REFERENCES DimSource (source_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS DimRoadSegment (
  osm_way_id BIGINT NOT NULL,
  road_name VARCHAR(255) NULL,
  road_reference VARCHAR(120) NULL,
  highway_type VARCHAR(100) NULL,
  surface VARCHAR(100) NULL,
  smoothness VARCHAR(100) NULL,
  access VARCHAR(100) NULL,
  motor_vehicle VARCHAR(100) NULL,
  bridge VARCHAR(100) NULL,
  tunnel VARCHAR(100) NULL,
  maxspeed DOUBLE NULL,
  lanes DOUBLE NULL,
  geometry LONGTEXT NULL,
  coordinate_count INT NULL,
  source VARCHAR(100) NULL,
  collection_date VARCHAR(64) NULL,
  PRIMARY KEY (osm_way_id)
) ENGINE=InnoDB;
