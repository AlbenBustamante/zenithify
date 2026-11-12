import { inject, Injectable } from '@angular/core';
import { BOOKMARK_PORT } from '../../ports/ports.tokens';
import { CreateBookmarkDto, UpdateBookmarkDto, BookmarkFilters } from '../../ports/inbound/bookmark-port';
import { Bookmark } from '../../../domain/entities';

@Injectable({ providedIn: 'root' })
export class CreateBookmarkUseCase {
  private bookmarkPort = inject(BOOKMARK_PORT);

  async execute(dto: CreateBookmarkDto): Promise<Bookmark> {
    return this.bookmarkPort.create(dto);
  }
}

@Injectable({ providedIn: 'root' })
export class UpdateBookmarkUseCase {
  private bookmarkPort = inject(BOOKMARK_PORT);

  async execute(id: string, dto: UpdateBookmarkDto): Promise<Bookmark> {
    return this.bookmarkPort.update(id, dto);
  }
}

@Injectable({ providedIn: 'root' })
export class DeleteBookmarkUseCase {
  private bookmarkPort = inject(BOOKMARK_PORT);

  async execute(id: string): Promise<void> {
    const bookmark = await this.bookmarkPort.findById(id);
    if (!bookmark) throw new Error('Bookmark not found');

    await this.bookmarkPort.delete(id);
  }
}

@Injectable({ providedIn: 'root' })
export class ListBookmarksUseCase {
  private bookmarkPort = inject(BOOKMARK_PORT);

  async execute(filters?: BookmarkFilters): Promise<Bookmark[]> {
    return this.bookmarkPort.findAll(filters);
  }
}