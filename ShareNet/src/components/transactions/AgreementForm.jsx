import { useState } from 'react';
import { Input, Button } from '../ui';

export default function AgreementForm({ item, transaction, onSubmit, isLoading }) {
    const isGive = item?.mode === 'GIVE';
    const isRent = item?.mode === 'RENT';

    const today = new Date().toISOString().slice(0, 10);
    const requested = transaction?.request?.rentalStartDate;
    const [formData, setFormData] = useState({
        agreedPrice: isGive ? 0 : (transaction?.agreedPrice ?? item?.price ?? ''),
        agreedDuration: transaction?.agreedDuration ?? '',
        startDate: requested && requested >= today ? requested : today,
        terms: ''
    });
    const handleChange = ({ target: { name, value } }) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    const days = Number(formData.agreedDuration);
    const end = new Date(Date.parse(formData.startDate) + days * 86400000);
    const endDate = Number.isSafeInteger(days) && days > 0 && Number.isFinite(end.getTime()) && end.getUTCFullYear() <= 9999
        ? end.toISOString().slice(0, 10) : '';
    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({
            ...formData,
            endDate,
            agreedPrice: isGive ? 0 : formData.agreedPrice
        });
    };

    const minDate = new Date().toISOString().split('T')[0];

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {isGive ? (
                <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 font-medium">
                    This is a free item — no price needed.
                </div>
            ) : (
                <Input
                    label={`Agreed Price ($)${isRent ? ' per day' : ''}`}
                    name="agreedPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.agreedPrice}
                    onChange={handleChange}
                    required
                />
            )}

            {isRent && (
                <>
                    <Input
                        label="Duration (days)"
                        name="agreedDuration"
                        type="number"
                        min={item?.rentalTerms?.minDays ?? 1}
                        max={item?.rentalTerms?.maxDays}
                        value={formData.agreedDuration}
                        onChange={handleChange}
                        required
                    />
                    <Input
                        label="Start Date"
                        name="startDate"
                        type="date"
                        min={minDate}
                        value={formData.startDate}
                        onChange={handleChange}
                        required
                    />
                    <Input
                        label="End Date"
                        name="endDate"
                        type="date"
                        min={formData.startDate || minDate}
                        value={endDate}
                        onChange={handleChange}
                        required
                        disabled
                    />
                </>
            )}

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Terms & Conditions (Optional)
                </label>
                <textarea
                    name="terms"
                    value={formData.terms}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Any additional terms or notes..."
                />
            </div>

            <Button type="submit" loading={isLoading} className="w-full">
                Propose Agreement
            </Button>
        </form>
    );
}
