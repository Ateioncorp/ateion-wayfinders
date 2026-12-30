export interface Comment {
  id: string;
  body: string;
  createdAt: string;
  authorName: string;
  /** True when the signed-in person wrote it. The author's id is never sent. */
  isMine: boolean;
}

export interface CommentThread extends Comment {
  replies: Comment[];
}

export interface CommentPage {
  items: CommentThread[];
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  /** Every visible comment and reply on the page. */
  totalComments: number;
}
