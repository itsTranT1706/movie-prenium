export class ReviewCategory {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly description: string | null,
    public readonly logo: string | null,
    public readonly order: number,
    public readonly isActive: boolean,
    public readonly color: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly posts?: any[],
  ) {}

  static create(id: string, props: Partial<ReviewCategory>): ReviewCategory {
    return new ReviewCategory(
      id,
      props.name || '',
      props.slug || '',
      props.description || null,
      props.logo || null,
      props.order || 0,
      props.isActive !== undefined ? props.isActive : true,
      props.color || null,
      props.createdAt || new Date(),
      props.updatedAt || new Date(),
      props.posts,
    );
  }

  getProps() {
    return {
      name: this.name,
      slug: this.slug,
      description: this.description,
      logo: this.logo,
      order: this.order,
      isActive: this.isActive,
      color: this.color,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
