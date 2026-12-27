import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Card, Loader } from '../components/ui';
import { ItemForm } from '../components/items';
import useItemStore from '../stores/itemStore';

export default function EditItem() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { currentItem, isLoading: isFetching, fetchItem, updateItem } = useItemStore();
    const [isLoading, setIsLoading] = useState(false);

    const [loadError, setLoadError] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let active = true;
        setLoadError(null);
        fetchItem(id).catch(error => {
            if (active) setLoadError(error.response?.data?.message || 'Could not load this item.');
        });
        return () => { active = false; };
    }, [id, fetchItem, attempt]);

    const handleSubmit = async (formData) => {
        setIsLoading(true);
        try {
            await updateItem(id, formData);
            toast.success('Item updated successfully!');
            navigate('/my-items');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update item');
        } finally {
            setIsLoading(false);
        }
    };

    if (loadError) {
        return (
            <div className="py-12 text-center space-y-4" role="alert">
                <p>{loadError}</p>
                <button className="text-blue-700 underline" onClick={() => setAttempt(n => n + 1)}>Try again</button>
            </div>
        );
    }
    if (isFetching || currentItem?._id !== id) {
        return (
            <div className="flex justify-center py-12">
                <Loader size="lg" />
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Item</h1>
            <Card>
                <Card.Body>
                    <ItemForm
                        initialData={currentItem}
                        onSubmit={handleSubmit}
                        isLoading={isLoading}
                    />
                </Card.Body>
            </Card>
        </div>
    );
}
