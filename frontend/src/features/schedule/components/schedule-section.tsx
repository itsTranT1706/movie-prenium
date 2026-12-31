'use client';

import { useId, useState } from 'react';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { CarouselNavigation } from '@/shared/components/ui/carousel-navigation';
import { ViewAllLink } from '@/shared/components/ui';
import { useSchedule } from '../hooks/use-schedule';
import { addDays, dayName, daysFrom, shortDate, vietnamNow } from '../lib/schedule';
import { ReleaseCard } from './release-card';

const DAYS = 4;

/** What comes out in the next days, on the home page. Hidden when that is nothing. */
export function ScheduleSection() {
    const uid = useId().replace(/:/g, '');
    const [today] = useState(() => vietnamNow().day);
    const [picked, setPicked] = useState<string | null>(null);
    const { data } = useSchedule(today, addDays(today, DAYS - 1));

    if (!data?.items.length) return null;

    const days = daysFrom(today, DAYS);
    const day = picked ?? days.find((d) => data.items.some((item) => item.date === d)) ?? today;
    const releases = data.items.filter((item) => item.date === day);
    const [prevClass, nextClass] = [`nav-prev-${uid}`, `nav-next-${uid}`];

    return (
        <section className="py-4 lg:py-5">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                <div className="flex justify-start items-center">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg mr-4 leading-tight">
                        Lịch chiếu phim
                    </h2>
                    <ViewAllLink href="/lich-chieu" label="Xem lịch" />
                </div>
                <p className="mt-2 text-sm text-zinc-400">Đón đầu những bộ phim bạn mong chờ</p>

                <div className="my-4 flex gap-2 overflow-x-auto scrollbar-hide" role="group" aria-label="Chọn ngày">
                    {days.map((d) => (
                        <button
                            key={d}
                            type="button"
                            onClick={() => setPicked(d)}
                            aria-pressed={d === day}
                            className={`shrink-0 rounded-md px-4 py-2 text-xs md:text-sm font-bold transition-colors ${
                                d === day ? 'bg-white text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                            {dayName(d, today)}{d > addDays(today, 1) && ` ${shortDate(d)}`}
                        </button>
                    ))}
                </div>

                {releases.length ? (
                    <div className="relative group/row">
                        <CarouselNavigation prevClassName={prevClass} nextClassName={nextClass} />
                        <Swiper
                            key={day}
                            modules={[Navigation]}
                            navigation={{ prevEl: `.${prevClass}`, nextEl: `.${nextClass}` }}
                            slidesPerView={2}
                            spaceBetween={12}
                            breakpoints={{ 768: { slidesPerView: 3 }, 1024: { slidesPerView: 4, spaceBetween: 16 }, 1536: { slidesPerView: 5, spaceBetween: 16 } }}
                            grabCursor
                            className="w-full"
                        >
                            {releases.map((release) => <SwiperSlide key={release.id}><ReleaseCard release={release} /></SwiperSlide>)}
                        </Swiper>
                    </div>
                ) : (
                    <p className="py-12 text-center text-sm text-zinc-400">Không có phim nào phát hành ngày này.</p>
                )}
            </div>
        </section>
    );
}
