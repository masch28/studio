
'use client';

import { useEffect, useState, useMemo } from 'react';
import { getAllGauges, getAllPeople } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { GaugeStatusBadge } from '@/components/gauge-status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Printer, Loader2, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import { de, enUS } from 'date-fns/locale';
import Link from 'next/link';
import type { Gauge, Person, GaugeStatus } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useI18n } from '@/hooks/use-i18n';

const GAUGE_STATUSES: GaugeStatus[] = ['OK', 'Due Soon', 'Overdue', 'Blocked', 'In Service'];

export default function ReportPage() {
  const [gauges, setGauges] = useState<Gauge[]>([]);
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<string[]>([]);
  const [responsiblePeople, setResponsiblePeople] = useState<Person[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [selectedResponsible, setSelectedResponsible] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const { i18n, language } = useI18n();
  const locale = language === 'de' ? de : enUS;

  useEffect(() => {
    async function fetchData() {
        const [gaugeData, peopleData] = await Promise.all([
            getAllGauges(),
            getAllPeople(),
        ]);
        gaugeData.sort((a, b) => a.itemNumber.localeCompare(b.itemNumber));
        setGauges(gaugeData);

        const uniqueLocations = [...new Set(gaugeData.map(g => g.location))].sort();
        setLocations(uniqueLocations);
        
        const peopleInUse = new Set(gaugeData.map(g => g.responsible.id));
        const uniquePeople = peopleData.filter(p => peopleInUse.has(p.id)).sort((a, b) => a.name.localeCompare(b.name));
        setResponsiblePeople(uniquePeople);
        
        setLoading(false);
    }
    fetchData();
  }, []);

  const filteredGauges = useMemo(() => {
    return gauges.filter(gauge => {
        const locationMatch = selectedLocation === 'all' || gauge.location === selectedLocation;
        const responsibleMatch = selectedResponsible === 'all' || gauge.responsible.id === selectedResponsible;
        const statusMatch = selectedStatus === 'all' || gauge.status === selectedStatus;
        return locationMatch && responsibleMatch && statusMatch;
    });
  }, [gauges, selectedLocation, selectedResponsible, selectedStatus]);


  const handleExportCsv = () => {
    const headers = [
        "Name", "Item Number", "Serial Number", "Location", "Responsible", 
        "Status", "Last Calibration", "Next Calibration", "Type", "Supplier"
    ];
    const rows = filteredGauges.map(gauge => [
        `"${gauge.name.replace(/"/g, '""')}"`,
        `"${gauge.itemNumber}"`,
        `"${gauge.serialNumber}"`,
        `"${gauge.location}"`,
        `"${gauge.responsible.name}"`,
        `"${gauge.status}"`,
        `"${format(new Date(gauge.lastCalibrationDate), 'yyyy-MM-dd')}"`,
        `"${format(new Date(gauge.nextCalibrationDate), 'yyyy-MM-dd')}"`,
        `"${gauge.type}"`,
        `"${gauge.supplier}"`
    ].join(','));

    const csvContent = "data:text/csv;charset=utf-8," 
        + headers.join(',') + "\n" 
        + rows.join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "gauge_report.csv");
    document.body.appendChild(link); 
    link.click();
    document.body.removeChild(link);
  };
  
  const printUrl = `/dashboard/report/print?location=${selectedLocation}&responsible=${selectedResponsible}&status=${selectedStatus}`;


  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-4 text-lg">{i18n.loadingPrintView}...</span>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <header className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">{i18n.back}</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">{i18n.fullInventoryReport}</h1>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExportCsv} disabled={filteredGauges.length === 0}>
              <FileDown className="mr-2 h-4 w-4" />
              {i18n.exportCSV}
            </Button>
             <Button asChild>
                <Link href={printUrl} target="_blank">
                    <Printer className="mr-2 h-4 w-4" />
                    {i18n.print}
                </Link>
            </Button>
        </div>
      </header>
       <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger>
                    <SelectValue placeholder={i18n.filterByLocation} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{i18n.allLocations}</SelectItem>
                    {locations.map(loc => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select value={selectedResponsible} onValueChange={setSelectedResponsible}>
                <SelectTrigger>
                    <SelectValue placeholder={i18n.filterByResponsible} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{i18n.allResponsible}</SelectItem>
                    {responsiblePeople.map(person => (
                        <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                    <SelectValue placeholder={i18n.filterByStatus} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{i18n.allStatuses}</SelectItem>
                    {GAUGE_STATUSES.map(status => (
                        <SelectItem key={status} value={status}>{i18n[status.toLowerCase().replace(/\s+/g, '') as keyof typeof i18n] || status}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
      </div>
      
      <div className="border rounded-lg">
        <div className="p-4 border-b">
            <h2 className="text-xl font-semibold">{i18n.completeGaugeInventoryList}</h2>
            <p className="text-muted-foreground">
            {i18n.showingGauges.replace('{filteredCount}', String(filteredGauges.length)).replace('{totalCount}', String(gauges.length))} {i18n.reportGeneratedOn.replace('{date}', format(new Date(), 'P', { locale }))}
            </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{i18n.name}</TableHead>
              <TableHead>{i18n.itemNumber}</TableHead>
              <TableHead>{i18n.location}</TableHead>
              <TableHead>{i18n.responsible}</TableHead>
              <TableHead>{i18n.status}</TableHead>
              <TableHead>{i18n.nextCalibration}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredGauges.length > 0 ? (
              filteredGauges.map((gauge) => (
                <TableRow key={gauge.id}>
                  <TableCell>{gauge.name}</TableCell>
                  <TableCell>{gauge.itemNumber}</TableCell>
                  <TableCell>{gauge.location}</TableCell>
                  <TableCell>{gauge.responsible.name}</TableCell>
                  <TableCell>
                    <GaugeStatusBadge status={gauge.status} />
                  </TableCell>
                  <TableCell>{format(new Date(gauge.nextCalibrationDate), 'P', { locale })}</TableCell>
                </TableRow>
              ))
            ) : (
                <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                    {i18n.noGaugesMatchFilters}
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
