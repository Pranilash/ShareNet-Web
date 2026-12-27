import { ApiError } from './ApiError.js';
function check(ok, message) {
    if (!ok) throw new ApiError(400, message);
}
function number(value, label, whole = false) {
    check(['number', 'string'].includes(typeof value) && String(value).trim(), 'Enter ' + label);
    const n = Number(value);
    check(whole ? Number.isSafeInteger(n) && n > 0 : Number.isFinite(n) && n >= 0, 'Invalid ' + label);
    return n;
}
function flag(value) {
    check([true, false, 'true', 'false'].includes(value), 'Invalid option');
    return value === true || value === 'true';
}
export function listingFields(body, old = {}) {
    const mode = body.mode ?? old.mode;
    check(['RENT', 'GIVE', 'SELL'].includes(mode), 'Choose a listing type');
    const rent = mode === 'RENT';
    const instantClaim = mode === 'GIVE' && flag(body.instantClaim ?? old.instantClaim ?? false);
    const maxClaimers = instantClaim ? number(body.maxClaimers ?? old.maxClaimers ?? 1, 'number of claimers', true) : 1;
    check(maxClaimers <= 100, 'At most 100 claimers are allowed');
    const used = (old.claimedBy || []).filter(c => c.status !== 'CANCELLED').length;
    if (used) check(instantClaim && maxClaimers >= used, 'Keep enough slots for existing claims');
    const t = old.rentalTerms || {};
    const rentalTerms = {};
    if (rent) {
        for (const key of ['min', 'max']) {
            const raw = body[key + 'RentalDays'] ?? t[key + 'Days'];
            if (raw != null && raw !== '') rentalTerms[key + 'Days'] = number(raw, key + ' days', true);
        }
        check((rentalTerms.minDays ?? 1) <= (rentalTerms.maxDays ?? Infinity), 'Check the rental day range');
        rentalTerms.depositRequired = flag(body.depositRequired ?? t.depositRequired ?? false);
        if (rentalTerms.depositRequired) rentalTerms.depositAmount = number(body.depositAmount ?? t.depositAmount, 'deposit');
    }
    const pickupLocation = body.pickupLocation ?? old.pickupLocation ?? '';
    check(typeof pickupLocation === 'string', 'Invalid pickup location');
    const schedule = String(body.availabilitySchedule ?? old.availabilitySchedule ?? '').toUpperCase();
    const availabilitySchedule = schedule === 'FLEXIBLE' || !schedule ? 'ANYTIME' : schedule === 'CUSTOM' ? 'BY_APPOINTMENT' : schedule;
    check(['ANYTIME','WEEKDAYS','WEEKENDS','EVENINGS','BY_APPOINTMENT'].includes(availabilitySchedule), 'Choose a pickup schedule');
    return {
        mode, instantClaim, maxClaimers, rentalTerms, pickupLocation: pickupLocation.trim(), availabilitySchedule,
        price: mode === 'GIVE' ? 0 : number(body.price ?? old.price, 'price')
    };
}
export function retainedPhotos(value, existing, added) {
    let refs = existing;
    if (value !== undefined) {
        try { refs = JSON.parse(value); } catch { throw new ApiError(400, 'Invalid photo selection'); }
        check(Array.isArray(refs) && new Set(refs).size === refs.length && refs.every(url => existing.includes(url)), 'Invalid photo selection');
    }
    check(refs.length + added <= 5, 'Select up to five photos');
    return [...refs];
}
export function checkDays(days, terms = {}) {
    const count = number(days, 'rental duration', true);
    check(count >= (terms.minDays ?? 1) && count <= (terms.maxDays ?? Infinity), 'Choose a duration within the listing limits');
    return count;
}
export function dayString(value) {
    const date = new Date(value);
    check(typeof value === 'string' && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value, 'Choose a valid date');
    return value;
}
export function rentalEnd(start, days) {
    const date = new Date(dayString(start));
    date.setUTCDate(date.getUTCDate() + days);
    check(Number.isFinite(date.getTime()) && date.getUTCFullYear() <= 9999, 'Invalid rental end date');
    return date;
}
