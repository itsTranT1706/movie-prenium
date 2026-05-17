import { BaseEntity } from '@/shared/domain';

export interface CuratedListProps {
    key: string;
    title: string;
    layoutType: string;
    description?: string;
    isActive: boolean;
    order: number;
    createdAt: Date;
    updatedAt: Date;
    moviesCount?: number;
}

export class CuratedList extends BaseEntity<string> {
    private props: CuratedListProps;

    private constructor(id: string, props: CuratedListProps) {
        super(id);
        this.props = props;
    }

    get key(): string { return this.props.key; }
    get title(): string { return this.props.title; }
    get layoutType(): string { return this.props.layoutType; }
    get description(): string | undefined { return this.props.description; }
    get isActive(): boolean { return this.props.isActive; }
    get order(): number { return this.props.order; }
    get createdAt(): Date { return this.props.createdAt; }
    get updatedAt(): Date { return this.props.updatedAt; }
    get moviesCount(): number { return this.props.moviesCount || 0; }

    public static create(id: string, props: CuratedListProps): CuratedList {
        return new CuratedList(id, props);
    }
}
