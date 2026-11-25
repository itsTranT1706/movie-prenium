'use client';


import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { AuthDivider, AuthPageShell, GoogleAuthButton } from '@/features/auth/components/auth-layout';

function RegisterForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { register, isAuthenticated } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const redirectTo = searchParams.get('redirect') || '/';

    // Redirect if already authenticated
    useEffect(() => {
        if (isAuthenticated) {
            router.push(redirectTo);
        }
    }, [isAuthenticated, router, redirectTo]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password.length < 6) {
            toast.error('Mật khẩu phải có ít nhất 6 ký tự');
            return;
        }

        setIsLoading(true);

        const result = await register(email, password, name);

        setIsLoading(false);

        if (result.success) {
            toast.success('Đăng ký thành công!');
            if (typeof window !== 'undefined') {
                window.location.href = redirectTo;
            } else {
                router.push(redirectTo);
            }
        } else {
            toast.error(result.error || 'Đăng ký thất bại');
        }
    };

    return (
        <AuthPageShell title="Đăng ký">
            <form onSubmit={handleSubmit} className="space-y-3">
                {/* Email */}
                <div>
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={isLoading}
                        className="w-full px-4 py-3 bg-[#333] border border-[#555] rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:bg-[#454545] focus:border-gray-400 transition-colors disabled:opacity-50"
                    />
                </div>

                {/* Password */}
                <div className="relative">
                    <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Mật khẩu"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={isLoading}
                        className="w-full px-4 py-3 bg-[#333] border border-[#555] rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:bg-[#454545] focus:border-gray-400 transition-colors disabled:opacity-50"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
                    >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                </div>

                {/* Name */}
                <div>
                    <input
                        type="text"
                        placeholder="Tên hiển thị (tùy chọn)"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={isLoading}
                        className="w-full px-4 py-3 bg-[#333] border border-[#555] rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:bg-[#454545] focus:border-gray-400 transition-colors disabled:opacity-50"
                    />
                </div>

                {/* Password Requirements */}
                <div className="text-xs text-gray-400 leading-relaxed pt-1">
                    Mật khẩu phải có ít nhất 6 ký tự.
                </div>

                {/* Submit */}
                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="liquid-button-container group w-full"
                    >
                        <div className="liquid-bg" />
                        <div className="liquid-button-wrapper w-full py-3">
                            <span className="relative z-10">
                                {isLoading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
                            </span>
                        </div>
                    </button>
                </div>

                <AuthDivider />

                <GoogleAuthButton label="Đăng ký bằng Google" />


                {/* Terms */}
                <div className="text-xs text-gray-400 leading-relaxed pt-2">
                    Bằng cách đăng ký, bạn đồng ý với{' '}
                    <Link href="/terms" className="text-gray-300 hover:underline">
                        Điều khoản sử dụng
                    </Link>
                    {' '}và{' '}
                    <Link href="/privacy" className="text-gray-300 hover:underline">
                        Chính sách quyền riêng tư
                    </Link>
                    .
                </div>
            </form>

            {/* Sign In Link */}
            <div className="mt-6 text-gray-400 text-sm">
                Đã có tài khoản?{' '}
                <Link href="/login" className="text-white hover:underline font-medium">
                    Đăng nhập
                </Link>
                .
            </div>

            {/* reCAPTCHA notice */}
            <div className="mt-3 text-xs text-gray-500 leading-relaxed">
                Trang này được bảo vệ bởi Google reCAPTCHA để đảm bảo bạn không phải là robot.{' '}
                <button type="button" className="text-blue-500 hover:underline">
                    Tìm hiểu thêm
                </button>
                .
            </div>
        </AuthPageShell>
    );
}


export default function RegisterPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="text-white">Loading...</div>
            </div>
        }>
            <RegisterForm />
        </Suspense>
    );
}
