import { allowedAddOns } from "../config/tripOptions.js";
import { getPool } from "../db.js";

export async function createTrip(request, response, next) {
  try {
    const {
      fullName,
      phone,
      email,
      packageId,
      destinationId,
      preferredDate,
      travelers,
      addons,
    } = request.body ?? {};

    if (
      typeof fullName !== "string" ||
      fullName.trim().length < 2 ||
      fullName.trim().length > 120 ||
      typeof phone !== "string" ||
      phone.trim().length < 7 ||
      phone.trim().length > 40 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof packageId !== "string" && typeof destinationId !== "string" ||
      Boolean(packageId) === Boolean(destinationId) ||
      typeof preferredDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
      Number.isNaN(Date.parse(`${preferredDate}T00:00:00Z`)) ||
      new Date(`${preferredDate}T00:00:00Z`).toISOString().slice(0, 10) !== preferredDate ||
      preferredDate < new Date().toISOString().slice(0, 10) ||
      !Number.isInteger(travelers) ||
      travelers < 1 ||
      travelers > 30 ||
      !Array.isArray(addons) ||
      addons.some((addon) => !allowedAddOns.has(addon))
    ) {
      return response.status(400).json({ error: "Please check the request details." });
    }

    const pool = getPool();
    let tripDetails;
    if (packageId) {
      const { rows } = await pool.query(
        `SELECT p.id AS package_id, p.name AS package_name,
                p.duration_days, p.price_per_person, p.inclusions,
                string_agg(DISTINCT d.name, ', ' ORDER BY d.name) AS destination_name,
                string_agg(DISTINCT d.city, ', ' ORDER BY d.city) AS destination_city,
                (array_agg(d.id ORDER BY d.name, d.city))[1] AS destination_id
         FROM public.packages p
         JOIN public.destination_packages dp ON dp.package_id = p.id
         JOIN public.destinations d
           ON d.id = dp.destination_id AND d.is_active
         WHERE p.id = $1 AND p.is_active
         GROUP BY p.id`,
        [packageId],
      );
      tripDetails = rows[0];
    } else {
      const { rows } = await pool.query(
        `SELECT id AS destination_id, name AS destination_name, city AS destination_city,
                duration_days, price_per_person, name || ' custom trip' AS package_name
         FROM public.destinations
         WHERE id = $1 AND is_active AND price_per_person > 0`,
        [destinationId],
      );
      tripDetails = rows[0];
      if (tripDetails) {
        tripDetails.package_id = null;
        tripDetails.inclusions = ["Hotel", "Logistics", "Activities", "Tour guide"];
      }
    }

    if (!tripDetails) {
      return response.status(400).json({
        error: packageId
          ? "Please select an available package."
          : "Please select an available destination.",
      });
    }

    const pricePerPerson = Number(tripDetails.price_per_person);
    const packagePrice = pricePerPerson * travelers;
    const depositAmount = Math.round(packagePrice * 0.25 * 100) / 100;
    const result = await pool.query(
      `INSERT INTO public.trips
         (customer_name, customer_phone, customer_email, destination_id, package_id,
          destination_name, destination_city, package_name, package_days,
          preferred_date, travelers, addons, price_per_person, package_total,
          deposit_amount, deposit_status, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
               'pending', 'pending')
       RETURNING id, deposit_amount, deposit_status, created_at`,
      [
        fullName.trim(),
        phone.trim(),
        email.trim().toLowerCase(),
        tripDetails.destination_id,
        tripDetails.package_id,
        tripDetails.destination_name,
        tripDetails.destination_city,
        tripDetails.package_name,
        tripDetails.duration_days,
        preferredDate,
        travelers,
        addons,
        pricePerPerson,
        packagePrice,
        depositAmount,
      ],
    );

    response.status(201).json({
      request: result.rows[0],
      paymentStatus: "pending",
      message: "Your travel request is saved. The deposit is due once payment is enabled.",
    });
  } catch (error) {
    next(error);
  }
}

export async function listTrips(_request, response, next) {
  try {
    const { rows } = await getPool().query(
      `SELECT id, customer_name AS full_name, customer_phone AS phone,
              customer_email AS email, destination_name, destination_city,
              preferred_date AS travel_date, travelers, addons, package_name,
              package_total AS package_price, deposit_amount,
              deposit_status, status, created_at
       FROM public.trips
       ORDER BY created_at DESC`,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
}
