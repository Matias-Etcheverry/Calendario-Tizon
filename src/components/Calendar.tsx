import { useState, useEffect } from 'react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, startOfWeek, endOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Evento {
    id: string;
    title: string;
    date: string;
    start_time: string;
    end_time: string;
}

interface CalendarProps {
    currentDate: Date;
    setCurrentDate: (date: Date) => void;
    refreshTrigger?: number;
    onDayClick?: (date: Date, events: Evento[]) => void;
}

export default function Calendar({ currentDate, setCurrentDate, refreshTrigger = 0, onDayClick }: CalendarProps) {
    const [events, setEvents] = useState<Evento[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchEvents();
    }, [currentDate, refreshTrigger]);

    const fetchEvents = async () => {
        setLoading(true);
        const start = format(startOfMonth(currentDate), 'yyyy-MM-dd');
        const end = format(endOfMonth(currentDate), 'yyyy-MM-dd');

        const { data, error } = await supabase
            .from('eventos')
            .select('*')
            .gte('date', start)
            .lte('date', end)
            .order('date', { ascending: true })
            .order('start_time', { ascending: true });

        if (!error && data) {
            setEvents(data);
        }
        setLoading(false);
    };

    const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

    // Determine days to display (including overflow days from previous/next months)
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = eachDayOfInterval({ start: startDate, end: endDate });

    const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-800 transition-colors duration-200">
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white capitalize transition-colors">
                    {format(currentDate, 'MMMM yyyy', { locale: es })}
                </h3>
                <div className="flex gap-2">
                    <button onClick={prevMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-600 dark:text-slate-400">
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button onClick={nextMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-600 dark:text-slate-400">
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700">
                {weekDays.map(day => (
                    <div key={day} className="py-2 text-center text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 auto-rows-fr bg-slate-200 dark:bg-slate-700 gap-px pb-px relative transition-colors duration-200">
                {loading && (
                    <div className="absolute inset-0 bg-white/50 dark:bg-slate-800/50 backdrop-blur-[1px] flex items-center justify-center z-10 transition-colors">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-state-blue-900 dark:border-state-blue-400"></div>
                    </div>
                )}
                {days.map((day) => {
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isToday = isSameDay(day, new Date());
                    const dayEvents = events.filter(e => e.date === format(day, 'yyyy-MM-dd'));

                    return (
                        <div
                            key={day.toString()}
                            onClick={() => onDayClick && onDayClick(day, dayEvents)}
                            className={`min-h-[80px] sm:min-h-[120px] max-h-[120px] sm:max-h-[160px] bg-white dark:bg-slate-800 p-1 sm:p-2 flex flex-col transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer overflow-hidden ${!isCurrentMonth ? 'text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-800/50' : 'text-slate-900 dark:text-slate-200'
                                }`}
                        >
                            <div className="flex justify-center sm:justify-start items-start mb-1">
                                <span className={`text-xs sm:text-sm font-medium w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-state-blue-900 dark:bg-state-blue-700 text-white dark:text-white' : ''
                                    }`}>
                                    {format(day, 'd')}
                                </span>
                                {/* Mobile indicators dot if there are events */}
                                {dayEvents.length > 0 && (
                                    <span className="w-1.5 h-1.5 bg-state-blue-500 rounded-full mt-1.5 ml-1 sm:hidden"></span>
                                )}
                            </div>
                            <div className="flex-1 space-y-1 overflow-y-auto pr-1 stylish-scrollbar hidden sm:block">
                                {dayEvents.map(event => (
                                    <div
                                        key={event.id}
                                        className="px-1.5 py-1 text-[10px] sm:text-xs rounded border border-transparent bg-state-blue-900 dark:bg-state-blue-700 text-white dark:text-white truncate shadow-sm transition-colors"
                                        title={`${event.title} (${event.start_time.substring(0, 5)} - ${event.end_time.substring(0, 5)})`}
                                    >
                                        <span className="font-semibold mr-1">{event.start_time.substring(0, 5)}</span>
                                        {event.title}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
