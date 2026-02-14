import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface PlaceholderTableProps {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

export function PlaceholderTable({ title, columns, rows }: PlaceholderTableProps) {
  return (
    <div className="rounded border border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-muted/50">
        <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">{title}</h4>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent border-b border-border">
            {columns.map((col, i) => (
              <TableHead
                key={i}
                className={cn(
                  'text-sm font-medium text-muted-foreground h-11 bg-muted/30',
                  i === 0 ? 'pl-5' : '',
                  i === columns.length - 1 ? 'pr-5 text-right' : ''
                )}
              >
                {col}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex} className="hover:bg-muted/30 border-b border-border last:border-0">
              {row.map((cell, cellIndex) => {
                const isReturnValue = typeof cell === 'string' && (cell.startsWith('+') || cell.startsWith('-'));
                const isPositive = typeof cell === 'string' && cell.startsWith('+');
                const isNegative = typeof cell === 'string' && cell.startsWith('-');
                
                return (
                  <TableCell
                    key={cellIndex}
                    className={cn(
                      'text-base py-3 font-mono',
                      cellIndex === 0 ? 'pl-5 font-sans' : '',
                      cellIndex === row.length - 1 ? 'pr-5 text-right' : '',
                      isReturnValue && isPositive && 'text-success font-medium',
                      isReturnValue && isNegative && 'text-destructive font-medium'
                    )}
                  >
                    {cell}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
