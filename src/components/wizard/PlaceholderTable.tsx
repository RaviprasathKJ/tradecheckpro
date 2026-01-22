import { motion } from 'framer-motion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface PlaceholderTableProps {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

export function PlaceholderTable({ title, columns, rows }: PlaceholderTableProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-card rounded-xl border border-border overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-border">
        <h4 className="text-sm font-medium text-muted-foreground">{title}</h4>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col, i) => (
              <TableHead
                key={i}
                className={cn(
                  'text-xs font-semibold uppercase tracking-wider text-muted-foreground',
                  i === 0 ? 'pl-4' : '',
                  i === columns.length - 1 ? 'pr-4 text-right' : ''
                )}
              >
                {col}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow
              key={rowIndex}
              className="hover:bg-accent/50 transition-colors"
            >
              {row.map((cell, cellIndex) => (
                <TableCell
                  key={cellIndex}
                  className={cn(
                    'text-sm',
                    cellIndex === 0 ? 'pl-4 font-medium' : '',
                    cellIndex === row.length - 1 ? 'pr-4 text-right font-mono' : '',
                    typeof cell === 'number' && cell > 0 && 'text-success',
                    typeof cell === 'number' && cell < 0 && 'text-destructive'
                  )}
                >
                  {typeof cell === 'number' && cell > 0 ? `+${cell}%` : typeof cell === 'number' ? `${cell}%` : cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </motion.div>
  );
}
