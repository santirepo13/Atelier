SELECT oi.order_id, oi.product_id, oi.product_name, oi.product_price, oi.product_image, oi.quantity
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE oi.order_id = ANY($1::INTEGER[])
  AND o.user_id = $2
ORDER BY oi.order_id, oi.id;
