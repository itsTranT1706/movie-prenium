'use client';
// Force HMR update

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Users, Lock, Globe } from 'lucide-react';
import { toast } from 'sonner';

interface RoomCreationModalProps {
    movieId: string;
    movieTitle: string;
    trigger?: React.ReactNode;
}

export const RoomCreationModal: React.FC<RoomCreationModalProps> = ({ movieId, movieTitle, trigger }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState(`Watch ${movieTitle} together`);
    const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleCreate = async () => {
        // Updated: direct fetch to fix HMR cache issue
        try {
            setIsLoading(true);
            // Direct fetch to bypass any module loading issues
            const token = localStorage.getItem('auth_token');
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
            const baseUrl = apiUrl.includes('/api/v1') ? apiUrl : `${apiUrl}/api/v1`;

            const res = await fetch(`${baseUrl}/watch-together/rooms`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    movieId,
                    title,
                    visibility,
                    password: visibility === 'PRIVATE' ? password : undefined,
                }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.message || 'Failed to create room');
            }

            const room = await res.json();
            toast.success('Room created!');
            setIsOpen(false);

            // Redirect
            window.location.href = `/watch-together/${room.id}`;
        } catch (error: any) {
            toast.error(error.message || 'Failed to create room');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || <Button variant="outline"><Users className="mr-2 h-4 w-4" /> Watch Together</Button>}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-black/90 border-white/10 text-white">
                <DialogHeader>
                    <DialogTitle>Create Watch Party</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Room Title</Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="bg-white/5 border-white/10"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label>Visibility</Label>
                        <RadioGroup defaultValue="PUBLIC" onValueChange={(v) => setVisibility(v as any)} className="flex gap-4">
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="PUBLIC" id="public" />
                                <Label htmlFor="public" className="flex items-center cursor-pointer">
                                    <Globe className="mr-1 h-3 w-3" /> Public
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="PRIVATE" id="private" />
                                <Label htmlFor="private" className="flex items-center cursor-pointer">
                                    <Lock className="mr-1 h-3 w-3" /> Private
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>

                    {visibility === 'PRIVATE' && (
                        <div className="grid gap-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="bg-white/5 border-white/10"
                            />
                        </div>
                    )}
                </div>
                <div className="flex justify-end">
                    <Button onClick={handleCreate} disabled={isLoading} className="bg-red-600 hover:bg-red-700">
                        {isLoading ? 'Creating...' : 'Create Room'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
