'use client';

/**
 * Client-side data table for admin lists, after the AdminCN transaction datatable
 * (AdminCN v1.0.0, shadcn/studio, MIT). Sorting and pagination happen in the browser
 * on the rows the screen already loaded; it never fetches on its own.
 */

import { useState } from 'react';
import {
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    type Column,
    type ColumnDef,
    type PaginationState,
    type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/features/admin/ui/button';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from '@/features/admin/ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/features/admin/ui/table';
import { usePagination } from '@/features/admin/ui/use-pagination';
import { cn } from '@/shared/lib/utils';

export type { ColumnDef } from '@tanstack/react-table';

/** Clickable header that toggles sorting on a column. */
export function SortableHeader<T>({ column, title }: { column: Column<T, unknown>; title: string }) {
    const sorted = column.getIsSorted();
    const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;
    return (
        <button
            type="button"
            onClick={() => column.toggleSorting(sorted === 'asc')}
            className="-ml-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 hover:bg-ad-muted hover:text-ad-foreground"
        >
            {title}
            <Icon className="size-3.5 opacity-60" />
        </button>
    );
}

export function AdminDataTable<T>({
    data,
    columns,
    pageSize = 10,
    emptyText = 'Không có dữ liệu',
    getRowId,
    rowClassName,
    unit = 'mục',
}: {
    data: T[];
    columns: ColumnDef<T, any>[];
    pageSize?: number;
    emptyText?: string;
    getRowId?: (row: T, index: number) => string;
    rowClassName?: (row: T) => string | undefined;
    /** Noun used in the "1–10 / 42 mục" caption. */
    unit?: string;
}) {
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });
    const [sorting, setSorting] = useState<SortingState>([]);

    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({
        data,
        columns,
        getRowId,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        onPaginationChange: setPagination,
        onSortingChange: setSorting,
        autoResetPageIndex: true,
        state: { pagination, sorting },
    });

    const { pageIndex, pageSize: size } = table.getState().pagination;
    const total = table.getRowCount();
    const from = total === 0 ? 0 : pageIndex * size + 1;
    const to = Math.min(pageIndex * size + size, total);

    const { pages, showLeftEllipsis, showRightEllipsis } = usePagination({
        currentPage: pageIndex + 1,
        totalPages: table.getPageCount(),
        paginationItemsToDisplay: 3,
    });

    return (
        <div className="w-full">
            <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((group) => (
                        <TableRow key={group.id} className="hover:bg-transparent">
                            {group.headers.map((header) => (
                                <TableHead key={header.id} className="h-12 text-ad-muted-foreground first:pl-6 last:pr-6">
                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id} className={rowClassName?.(row.original)}>
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className="py-3 first:pl-6 last:pr-6">
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow className="hover:bg-transparent">
                            <TableCell colSpan={columns.length} className="h-24 text-center text-ad-muted-foreground">
                                {emptyText}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {total > size && (
                <div className="flex items-center justify-between gap-3 border-t px-6 py-4 max-sm:flex-col">
                    <p className="text-sm whitespace-nowrap text-ad-muted-foreground" aria-live="polite">
                        <span className="font-admin-mono tabular-nums">
                            {from}–{to}
                        </span>{' '}
                        / <span className="font-admin-mono tabular-nums">{total}</span> {unit}
                    </p>
                    <Pagination className="mx-0 w-auto">
                        <PaginationContent>
                            <PaginationItem>
                                <Button
                                    variant="ghost"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                    aria-label="Trang trước"
                                >
                                    <ChevronLeft aria-hidden />
                                    Trước
                                </Button>
                            </PaginationItem>
                            {showLeftEllipsis && (
                                <PaginationItem>
                                    <PaginationEllipsis />
                                </PaginationItem>
                            )}
                            {pages.map((page) => {
                                const isActive = page === pageIndex + 1;
                                return (
                                    <PaginationItem key={page}>
                                        <Button
                                            size="icon"
                                            variant={isActive ? 'default' : 'ghost'}
                                            className={cn('font-admin-mono tabular-nums', !isActive && 'text-ad-muted-foreground')}
                                            onClick={() => table.setPageIndex(page - 1)}
                                            aria-current={isActive ? 'page' : undefined}
                                        >
                                            {page}
                                        </Button>
                                    </PaginationItem>
                                );
                            })}
                            {showRightEllipsis && (
                                <PaginationItem>
                                    <PaginationEllipsis />
                                </PaginationItem>
                            )}
                            <PaginationItem>
                                <Button
                                    variant="ghost"
                                    onClick={() => table.nextPage()}
                                    disabled={!table.getCanNextPage()}
                                    aria-label="Trang sau"
                                >
                                    Sau
                                    <ChevronRight aria-hidden />
                                </Button>
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}
