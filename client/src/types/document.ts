export interface DocumentItem {
  _id: string;
  name: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
}

export interface DocumentDetail {
  id: string;
  name: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  previewText: string;
  createdAt: string;
}
