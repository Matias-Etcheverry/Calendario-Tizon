import { useState } from 'react';
import Calendar from './Calendar';
import EventModal from './EventModal';
import DayDetailModal from './DayDetailModal';
import { Download, Plus } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { startOfMonth, endOfMonth, format, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Dashboard() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isEventModalOpen, setIsEventModalOpen] = useState(false);
    const [eventToEdit, setEventToEdit] = useState<any | null>(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // DayDetailModal states
    const [isDayDetailOpen, setIsDayDetailOpen] = useState(false);
    const [selectedDayDate, setSelectedDayDate] = useState<Date | null>(null);
    const [selectedDayEvents, setSelectedDayEvents] = useState<any[]>([]);

    const handleDayClick = (date: Date, events: any[]) => {
        setSelectedDayDate(date);
        setSelectedDayEvents(events);
        setIsDayDetailOpen(true);
    };

    const openNewEventModal = () => {
        setEventToEdit(null);
        setIsEventModalOpen(true);
    };

    const handleExportMonth = async () => {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        const start = format(monthStart, 'yyyy-MM-dd');
        const end = format(monthEnd, 'yyyy-MM-dd');

        const { data: events, error } = await supabase
            .from('eventos')
            .select(`id, date, start_time, end_time, title, user_id`)
            .gte('date', start)
            .lte('date', end)
            .order('date', { ascending: true })
            .order('start_time', { ascending: true });

        if (error || !events) {
            alert('Error exportando datos: ' + (error?.message || 'Unknown error'));
            return;
        }

        if (events.length === 0) {
            alert('No hay eventos en este mes para exportar.');
            return;
        }

        // Export in Grid Format
        const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
        const days = eachDayOfInterval({ start: startDate, end: endDate });

        const aoa: any[][] = [];

        // Header Title Rows for printing
        aoa.push(['Centro Cultural Héctor Tizón']);
        aoa.push([`Calendario de ${format(currentDate, 'MMMM yyyy', { locale: es }).toUpperCase()}`]);
        aoa.push([]); // Empty spacing row

        // Days Header Row
        aoa.push(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']);

        // Group days in weeks
        let currentWeek: any[] = [];
        days.forEach((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayEvents = events.filter(e => e.date === dateStr);

            let cellText = `${format(day, 'd')}`; // Start cell with day number
            if (dayEvents.length > 0) {
                dayEvents.forEach(e => {
                    cellText += `\n- ${e.start_time.substring(0, 5)}: ${e.title}`;
                });
            }

            currentWeek.push(cellText);

            // If Sunday (end of week), push row to AOA
            if (currentWeek.length === 7) {
                aoa.push(currentWeek);
                currentWeek = [];
            }
        });

        const worksheet = XLSX.utils.aoa_to_sheet(aoa);

        // Merge title rows across all 7 columns (A to G)
        worksheet['!merges'] = [
            XLSX.utils.decode_range("A1:G1"),
            XLSX.utils.decode_range("A2:G2")
        ];

        // Auto-adjust columns width roughly to accommodate text
        const wscols = Array(7).fill({ wch: 30 });
        worksheet['!cols'] = wscols;

        // Force wrap_text true to display new lines in cell
        const range = XLSX.utils.decode_range(worksheet['!ref'] || "A1:G1");
        for (let R = range.s.r; R <= range.e.r; ++R) {
            for (let C = range.s.c; C <= range.e.c; ++C) {
                const add = XLSX.utils.encode_cell({ r: R, c: C });
                if (!worksheet[add]) continue;
                if (!worksheet[add].s) worksheet[add].s = {};
                worksheet[add].s.alignment = { wrapText: true, vertical: 'top' };
            }
        }

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Calendario');

        const fileName = `Calendario_${format(currentDate, 'MMMM_yyyy', { locale: es })}.xlsx`;
        XLSX.writeFile(workbook, fileName);
    };

    return (
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white transition-colors">Programación</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Administra los eventos del centro cultural</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleExportMonth}
                        className="flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-state-blue-500 shadow-sm transition-colors"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Exportar Mes (Grilla)</span>
                    </button>
                    <button
                        onClick={openNewEventModal}
                        className="flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2 bg-state-blue-900 border border-transparent rounded-md text-sm font-medium text-white hover:bg-state-blue-800 dark:bg-state-blue-700 dark:hover:bg-state-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-900 focus:ring-state-blue-500 shadow-sm transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Nuevo Evento</span>
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors duration-200">
                <Calendar
                    currentDate={currentDate}
                    setCurrentDate={setCurrentDate}
                    refreshTrigger={refreshTrigger}
                    onDayClick={handleDayClick}
                />
            </div>

            <EventModal
                isOpen={isEventModalOpen}
                onClose={() => setIsEventModalOpen(false)}
                selectedDate={currentDate}
                onSuccess={() => {
                    setRefreshTrigger(prev => prev + 1);
                    // Also close DayDetail if open to force refresh next time
                    setIsDayDetailOpen(false);
                }}
                eventToEdit={eventToEdit}
            />

            <DayDetailModal
                isOpen={isDayDetailOpen}
                onClose={() => setIsDayDetailOpen(false)}
                date={selectedDayDate}
                events={selectedDayEvents}
                onSuccess={() => setRefreshTrigger(prev => prev + 1)}
                onEditEvent={(event) => {
                    setIsDayDetailOpen(false);
                    setEventToEdit(event);
                    setIsEventModalOpen(true);
                }}
            />
        </main>
    );
}

