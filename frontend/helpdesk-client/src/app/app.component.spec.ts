
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { ApiService } from './services/api.service';
import { of } from 'rxjs';

describe('AppComponent', () => {
  let apiServiceMock: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiServiceMock = jasmine.createSpyObj(
      'ApiService',
      ['checkHealth']
    );

    apiServiceMock.checkHealth.and.returnValue(
      of({ message: 'Backend is running!' })
    );

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: ApiService, useValue: apiServiceMock }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    expect(app).toBeTruthy();
  });

  it('should check backend health when initialized', () => {
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    expect(apiServiceMock.checkHealth).toHaveBeenCalled();
  });

  it('should display the backend response message', () => {
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    expect(fixture.componentInstance.apiMessage)
      .toBe('Backend is running!');
  });
});
