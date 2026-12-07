/* =====================================================================================
   TAYEBAT — ADDITIONAL HELPER VIEWS FOR MILESTONE 3 UI
   Run this file ONCE after MS3_Database_Solution.sql and seed_data.sql.
   Does not modify any Milestone 2 tables, procedures, functions, or views.
   ===================================================================================== */

USE LocalDeliveryMarketplace_Team_53;
GO

SET NOCOUNT ON;
GO

-- 1. h_BusinessBrowseMeta
--    Enriches active businesses with type (Restaurant/Pharmacy), cuisine, food_category,
--    pharmacy_type, operating hours, open-now status, and expected delivery time.
CREATE OR ALTER VIEW dbo.h_BusinessBrowseMeta
AS
SELECT b.business_id,
       b.name AS business_name,
       b.description,
       CASE WHEN r.business_id IS NOT NULL THEN 'Restaurant'
            WHEN ph.business_id IS NOT NULL THEN 'Pharmacy'
       END AS business_type,
       r.cuisine_type,
       r.food_category,
       ph.pharmacy_type,
       b.zone_id,
       z.zone_name,
       b.opening_hour,
       b.closing_hour,
       dbo.h_IsBusinessOpen(b.opening_hour, b.closing_hour, CAST(GETDATE() AS TIME)) AS is_open_now,
       b.expected_delivery_time,
       b.status
FROM dbo.Business b
JOIN dbo.Zone z ON z.zone_id = b.zone_id
LEFT JOIN dbo.Restaurant r ON r.business_id = b.business_id
LEFT JOIN dbo.Pharmacy ph ON ph.business_id = b.business_id;
GO

-- 2. h_CategoriesByBusinessType
--    Returns distinct available product categories grouped by Restaurant vs. Pharmacy
--    so the Customer browsing UI only displays categories relevant to the selected type.
CREATE OR ALTER VIEW dbo.h_CategoriesByBusinessType
AS
SELECT DISTINCT
       CASE WHEN r.business_id IS NOT NULL THEN 'Restaurant'
            WHEN ph.business_id IS NOT NULL THEN 'Pharmacy'
       END AS business_type,
       p.category
FROM dbo.Product p
JOIN dbo.Business b ON b.business_id = p.business_id
LEFT JOIN dbo.Restaurant r ON r.business_id = b.business_id
LEFT JOIN dbo.Pharmacy ph ON ph.business_id = b.business_id
WHERE p.is_available = 1
  AND b.status = 'Active';
GO

-- 3. h_DailyOrdersTrend
--    Aggregates daily order counts and revenue for the Admin Insights trend chart.
CREATE OR ALTER VIEW dbo.h_DailyOrdersTrend
AS
SELECT CAST(o.order_date AS DATE) AS order_day,
       COUNT(*) AS order_count,
       CAST(SUM(o.total_amount) AS DECIMAL(10,2)) AS total_revenue
FROM dbo.Orders o
WHERE o.status <> 'Cancelled'
GROUP BY CAST(o.order_date AS DATE);
GO

PRINT 'Team_Helpers.sql views created successfully.';
GO
