/**
 * Fixed pick-lists for the artisan application: the 47 counties of Kenya and
 * the crafts the platform documents. These are choices on a form, not data
 * about any one artisan; whatever the artisan picks is stored as plain text
 * exactly as before (the `location` and `craftSpecialty` columns).
 */

export const KENYA_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay",
  "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii",
  "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
  "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi",
  "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River",
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
] as const;

export const CRAFT_SPECIALTIES = [
  "Beadwork",
  "Basketry & weaving",
  "Textiles & kikoy",
  "Leatherwork",
  "Jewellery & metalwork",
  "Pottery & ceramics",
  "Woodcarving",
  "Soapstone & stone carving",
  "Other"
] as const;
