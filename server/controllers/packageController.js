import { getPool } from "../db.js";

const packageListQuery = `
  SELECT p.id, p.name, p.description, p.itinerary_summary,
         p.duration_days AS days, p.price_per_person AS price, p.inclusions,
         COALESCE(
           json_agg(
             jsonb_build_object(
               'id', d.id,
               'name', d.name,
               'city', d.city,
               'image', d.image_url
             )
             ORDER BY d.name, d.city
           ) FILTER (WHERE d.id IS NOT NULL),
           '[]'::json
         ) AS destinations,
         (array_agg(d.image_url ORDER BY d.name, d.city)
           FILTER (WHERE d.id IS NOT NULL))[1] AS image
  FROM public.packages p
  LEFT JOIN public.destination_packages dp ON dp.package_id = p.id
  LEFT JOIN public.destinations d
    ON d.id = dp.destination_id AND d.is_active
  WHERE p.is_active
`;

export async function listPackages(_request, response, next) {
  try {
    const { rows } = await getPool().query(
      `${packageListQuery}
       GROUP BY p.id
       HAVING count(d.id) > 0
       ORDER BY p.created_at DESC, p.id`,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function listAdminPackages(_request, response, next) {
  try {
    const { rows } = await getPool().query(
      `${packageListQuery}
       GROUP BY p.id
       ORDER BY p.created_at DESC, p.id`,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function createPackage(request, response, next) {
  try {
    const {
      name,
      description,
      itinerarySummary,
      days,
      price,
      inclusions,
      destinationIds,
    } = request.body ?? {};
    const parsedDays = Number(days);
    const parsedPrice = Number(price);
    const uniqueDestinationIds = Array.isArray(destinationIds)
      ? [...new Set(destinationIds)]
      : [];
    const validUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 120 ||
      typeof description !== "string" ||
      description.trim().length > 1000 ||
      typeof itinerarySummary !== "string" ||
      itinerarySummary.trim().length > 2000 ||
      !Number.isInteger(parsedDays) ||
      parsedDays < 1 ||
      parsedDays > 365 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      parsedPrice > 10000000 ||
      !Array.isArray(inclusions) ||
      inclusions.length > 20 ||
      inclusions.some(
        (item) =>
          typeof item !== "string" ||
          !item.trim() ||
          item.trim().length > 100,
      ) ||
      uniqueDestinationIds.length === 0 ||
      uniqueDestinationIds.length !== destinationIds.length ||
      uniqueDestinationIds.some(
        (destinationId) =>
          typeof destinationId !== "string" || !validUuid.test(destinationId),
      )
    ) {
      return response.status(400).json({ error: "Please enter valid package details." });
    }

    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const { rows: destinations } = await client.query(
        `SELECT id
         FROM public.destinations
         WHERE is_active AND id = ANY($1::uuid[])`,
        [uniqueDestinationIds],
      );
      if (destinations.length !== uniqueDestinationIds.length) {
        await client.query("ROLLBACK");
        return response.status(400).json({
          error: "Select at least one active destination for the package.",
        });
      }

      const { rows } = await client.query(
        `INSERT INTO public.packages
           (name, description, itinerary_summary, duration_days,
            price_per_person, inclusions)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, description, itinerary_summary,
                   duration_days AS days, price_per_person AS price, inclusions`,
        [
          name.trim(),
          description.trim(),
          itinerarySummary.trim(),
          parsedDays,
          parsedPrice,
          JSON.stringify(inclusions.map((item) => item.trim())),
        ],
      );
      const createdPackage = rows[0];
      await client.query(
        `INSERT INTO public.destination_packages (destination_id, package_id)
         SELECT destination_id, $1
         FROM unnest($2::uuid[]) AS links(destination_id)`,
        [createdPackage.id, uniqueDestinationIds],
      );
      await client.query("COMMIT");

      response.status(201).json({
        ...createdPackage,
        destinations: uniqueDestinationIds.map((id) => ({ id })),
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
}

export async function deletePackage(request, response, next) {
  try {
    const { rowCount } = await getPool().query(
      "DELETE FROM public.packages WHERE id = $1",
      [request.params.id],
    );
    if (!rowCount) {
      return response.status(404).json({ error: "Package not found." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}
