'use client';

import { useState } from 'react';
import { toast } from 'sonner';

interface UseImageUploadReturn {
    selectedImage: File | null;
    imagePreview: string | null;
    uploading: boolean;
    handleImageSelect: (file: File) => void;
    handlePaste: (e: React.ClipboardEvent) => void;
    clearImage: () => void;
    setUploading: (value: boolean) => void;
}

export const useImageUpload = (): UseImageUploadReturn => {
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);

    const handleImageSelect = (file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error('Chỉ chấp nhận file ảnh');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa là 10MB');
            return;
        }

        setSelectedImage(file);
        const reader = new FileReader();
        reader.onload = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) handleImageSelect(file);
                break;
            }
        }
    };

    const clearImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
    };

    return {
        selectedImage,
        imagePreview,
        uploading,
        handleImageSelect,
        handlePaste,
        clearImage,
        setUploading,
    };
};