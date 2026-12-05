import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateUserMemoryRequest,
  ExportUserMemoriesResponse,
  ImportUserMemoriesRequest,
  ImportUserMemoriesResponse,
  UpdateUserMemoryRequest,
  UserMemoriesResponse,
  UserMemoryResponse,
} from '../../core/api/api-v1.models';

@Injectable({ providedIn: 'root' })
export class MemoriesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/memories`;

  list(): Observable<UserMemoriesResponse> {
    return this.http.get<UserMemoriesResponse>(this.baseUrl);
  }

  create(request: CreateUserMemoryRequest): Observable<UserMemoryResponse> {
    return this.http.post<UserMemoryResponse>(this.baseUrl, request);
  }

  update(memoryId: string, request: UpdateUserMemoryRequest): Observable<UserMemoryResponse> {
    return this.http.patch<UserMemoryResponse>(
      `${this.baseUrl}/${encodeURIComponent(memoryId)}`,
      request,
    );
  }

  delete(memoryId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(memoryId)}`);
  }

  importMemories(request: ImportUserMemoriesRequest): Observable<ImportUserMemoriesResponse> {
    return this.http.post<ImportUserMemoriesResponse>(`${this.baseUrl}/import`, request);
  }

  exportMemories(format: 'json' | 'markdown'): Observable<ExportUserMemoriesResponse> {
    const params = new HttpParams().set('format', format);
    return this.http.get<ExportUserMemoriesResponse>(`${this.baseUrl}/export`, { params });
  }
}
