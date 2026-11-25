import { randomUUID } from "node:crypto";
import { getPool } from "../db.js";
import {
  getStorageBucketName,
  getSupabaseClient,
} from "../supabaseClient.js";

export async function listDestinations(_request, response, next) {
  try {
    const { rows } = await getPool().query(
      `SELECT id, name, city, duration_days AS days,
              price_per_person AS price, image_url AS image, description
       FROM public.destinations d
       WHERE d.is_active AND d.price_per_person > 0
       ORDER BY d.name, d.city`,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function listAdminDestinations(_request, response, next) {
  try {
    const { rows } = await getPool().query(
      `SELECT id, name, city, duration_days AS days,
              price_per_person AS price, image_url AS image, description
       FROM public.destinations
       WHERE is_active
       ORDER BY name, city`,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function createDestination(request, response, next) {
  try {
    const { name, city, days, price, image, description } = request.body ?? {};
    const parsedDays = Number(days);
    const parsedPrice = Number(price);
    let imageUrl;
    try {
      imageUrl = new URL(image);
    } catch {
      imageUrl = null;
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      typeof city !== "string" ||
      !city.trim() ||
      city.trim().length > 100 ||
      !Number.isInteger(parsedDays) ||
      parsedDays < 1 ||
      parsedDays > 365 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      parsedPrice > 10000000 ||
      !imageUrl ||
      !["http:", "https:"].includes(imageUrl.protocol) ||
      typeof description !== "string" ||
      description.trim().length > 500
    ) {
      return response.status(400).json({ error: "Please enter valid destination details." });
    }

    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const { rows: destinationRows } = await client.query(
        `INSERT INTO public.destinations
           (name, city, duration_days, price_per_person, description, image_url)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, city, duration_days AS days,
                   price_per_person AS price, description, image_url`,
        [
          name.trim(),
          city.trim(),
          parsedDays,
          parsedPrice,
          description.trim(),
          imageUrl.href,
        ],
      );
      const destination = destinationRows[0];
      await client.query("COMMIT");
      response.status(201).json({
        id: destination.id,
        name: destination.name,
        city: destination.city,
        days: destination.days,
        price: destination.price,
        image: destination.image_url,
        description: destination.description,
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

export async function deleteDestination(request, response, next) {
  try {
    const { rowCount } = await getPool().query(
      "DELETE FROM public.destinations WHERE id = $1",
      [request.params.id],
    );
    if (!rowCount) {
      return response.status(404).json({ error: "Destination not found." });
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function uploadDestinationImage(request, response, next) {
  try {
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) {
      return response.status(400).json({ error: "Select an image to upload." });
    }

    const contentType = request.headers["content-type"];
    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const extension = extensions[contentType];
    if (!extension) {
      return response.status(415).json({
        error: "Upload a JPEG, PNG, or WebP image.",
      });
    }

    const filePath = `destinations/${randomUUID()}.${extension}`;
    const bucket = getSupabaseClient()
      .storage
      .from(getStorageBucketName());
    const { error } = await bucket.upload(filePath, request.body, {
      contentType,
      upsert: false,
    });
    if (error) {
      throw error;
    }

    const { data } = bucket.getPublicUrl(filePath);
    response.status(201).json({ imageUrl: data.publicUrl });
  } catch (error) {
    next(error);
  }
}
