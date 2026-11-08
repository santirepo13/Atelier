SELECT
    id,
    nombre,
    descripcion,
    imagen,
    ubicacion,
    created_at
FROM artists
WHERE id = $1;
