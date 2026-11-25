'use client';


import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth';
import { AuthDivider, AuthPageShell, GoogleAuthButton } from '@/features/auth/components/auth-layout';

function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { login, isAuthenticated } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(true);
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
        setIsLoading(true);

        const result = await login(email, password, rememberMe);

        setIsLoading(false);

        if (result.success) {
            toast.success('Đăng nhập thành công!');
            if (typeof window !== 'undefined') {
                window.location.href = redirectTo;
            } else {
                router.push(redirectTo);
            }
        } else {
            toast.error(result.error || 'Đăng nhập thất bại');
        }
    };
    

    return (
        <AuthPageShell title="Đăng nhập">
            <form onSubmit={handleSubmit} className="space-y-3">
                {/* Email */}
                <div>
                    <input
                        type="email"
                        placeholder="Email hoặc số điện thoại"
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
                                {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                            </span>
                        </div>
                    </button>
                </div>

                <AuthDivider />

                <GoogleAuthButton label="Đăng nhập bằng Google" />

                {/* Forgot Password */}
                <div className="text-center pt-3">
                    <Link href="/forgot-password" className="text-white hover:underline text-sm">
                        Quên mật khẩu?
                    </Link>
                </div>
            </form>


            {/* Remember Me */}
            <div className="mt-4">
                <label className="soul-checkbox-container group">
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="soul-checkbox-input"
                    />
                    <div className="soul-checkbox-box">
                        <Check className="soul-check-icon w-3 h-3" strokeWidth={4} />
                    </div>
                    <span className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors">
                        Ghi nhớ đăng nhập
                    </span>
                </label>
            </div>

            {/* Sign Up Link */}
            <div className="mt-6 text-gray-400 text-sm">
                Chưa có tài khoản PhePhim?{' '}
                <Link href="/register" className="text-white hover:underline font-medium">
                    Đăng ký ngay
                </Link>
                .
            </div>

            {/* Terms */}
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


export default function LoginPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="text-white">Loading...</div>
            </div>
        }>
            <LoginForm />
        </Suspense>
    );
}
