export function isValidPhone(value: string): boolean {
  return /^\+?[0-9\s().-]{7,20}$/.test(value.trim());
}

export function parsePositiveInteger(value: string, max = 99): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
    return null;
  }

  return parsed;
}

export function parsePickupTime(value: string): Date | null {
  const text = value.trim();
  const relativeMatch = /^in\s+(\d{1,3})\s*(min|mins|minutes|hour|hours)$/i.exec(text);

  if (relativeMatch) {
    const amount = Number(relativeMatch[1]);
    const unit = relativeMatch[2].toLowerCase();
    const minutes = unit.startsWith("hour") ? amount * 60 : amount;
    const date = new Date(Date.now() + minutes * 60_000);
    return date > new Date() ? date : null;
  }

  const date = new Date(text);
  if (Number.isNaN(date.getTime()) || date <= new Date()) {
    return null;
  }

  return date;
}
