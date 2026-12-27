import test from 'node:test';
import assert from 'node:assert/strict';
import { listingFields, retainedPhotos, checkDays, rentalEnd } from './src/utils/listing.js';
test('rental fields from a multipart form', () => {
    const result = listingFields({
        mode: 'RENT', price: '3.25', minRentalDays: '2', maxRentalDays: '6',
        depositRequired: 'true', depositAmount: '25', availabilitySchedule: 'weekends'
    });
    assert.equal(result.price, 3.25);
    assert.equal(result.availabilitySchedule, 'WEEKENDS');
    assert.deepEqual(result.rentalTerms, { minDays: 2, maxDays: 6, depositRequired: true, depositAmount: 25 });
});
test('absent fields survive, cleared fields reset', () => {
    const before = listingFields({ mode: 'RENT', price: '2', maxRentalDays: '4', pickupLocation: 'Library' });
    const result = listingFields({ maxRentalDays: '' }, before);
    assert.equal(result.pickupLocation, 'Library');
    assert.equal(result.rentalTerms.maxDays, undefined);
});
test('free mode resets price, deposit and unrelated fields', () => {
    const data = listingFields({ mode: 'GIVE', price: '10', instantClaim: 'false', depositRequired: 'true' });
    assert.equal(data.price, 0);
    assert.equal(data.instantClaim, false);
    assert.deepEqual(data.rentalTerms, {});
});
test('slot limits must cover existing claims', () => {
    const item = { mode: 'GIVE', instantClaim: true, claimedBy: [{status: 'PENDING_PICKUP'}, {status: 'COMPLETED'}] };
    assert.throws(() => listingFields({ maxClaimers: 1 }, item));
    assert.equal(listingFields({ maxClaimers: '2' }, item).maxClaimers, 2);
    for (const maxClaimers of [0, 101, 1.5]) assert.throws(() => listingFields({ maxClaimers }, item));
});
test('bad prices and rental ranges are rejected', () => {
    for (const price of ['-2', '', 'NaN', Infinity]) assert.throws(() => listingFields({ mode: 'SELL', price }));
    assert.throws(() => listingFields({ mode: 'RENT', price: 1, minRentalDays: 4, maxRentalDays: 1 }));
    assert.throws(() => checkDays(4, { maxDays: 3 }));
    assert.throws(() => checkDays(1.1));
    assert.equal(checkDays('2', { minDays: 2 }), 2);
});
test('photo edits respect membership, removal and total count', () => {
    const before = ['a','b'];
    assert.deepEqual(retainedPhotos('["b"]', before, 1), ['b']);
    assert.deepEqual(retainedPhotos('[]', before, 0), []);
    assert.deepEqual(retainedPhotos(undefined, before, 0), before);
    assert.throws(() => retainedPhotos('["c"]', before, 0));
    assert.throws(() => retainedPhotos('["a","a"]', before, 0));
    assert.throws(() => retainedPhotos(undefined, before, 4));
});
test('dates work across leap days and year boundaries', () => {
    assert.equal(rentalEnd('2028-02-28', 2).toISOString().slice(0,10), '2028-03-01');
    assert.equal(rentalEnd('2026-12-31', 1).toISOString().slice(0,10), '2027-01-01');
    assert.throws(() => rentalEnd('2026-02-29', 2));
    assert.throws(() => rentalEnd('', 2));
});
