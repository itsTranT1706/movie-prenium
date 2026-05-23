export class ReviewSection {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly description: string | null,
    public readonly layoutType: string,
    public readonly order: number,
    public readonly isActive: boolean,
    public readonly categoryId: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly backgroundColor: string | null,
    public readonly posts?: any[],
  ) {}

  static create(id: string, props: Partial<ReviewSection>): ReviewSection {
    return new ReviewSection(
      id,
      props.name || '',
      props.slug || '',
      props.description || null,
      props.layoutType || 'SPOTLIGHT',
      props.order || 0,
      props.isActive !== undefined ? props.isActive : true,
      props.categoryId || '',
      props.createdAt || new Date(),
      props.updatedAt || new Date(),
      props.backgroundColor || null,
      props.posts,
    );
  }

  getProps() {
    return {
      name: this.name,
      slug: this.slug,
      description: this.description,
      layoutType: this.layoutType,
      order: this.order,
      isActive: this.isActive,
      categoryId: this.categoryId,
      backgroundColor: this.backgroundColor,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
