
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LandingComponent } from './landing.component';

describe('LandingComponent', () => {
  let component: LandingComponent;
  let fixture: ComponentFixture<LandingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
  imports: [LandingComponent],
  providers: [provideRouter([])]
}).compileComponents();

    fixture = TestBed.createComponent(LandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should contain exactly three benefits', () => {
    expect(component.benefits.length).toBe(3);
  });

  it('should contain Easy Ticket Creation benefit', () => {
    const benefit = component.benefits[0];

    expect(benefit.icon).toBe('🎫');
    expect(benefit.title).toBe('Easy Ticket Creation');
    expect(benefit.description).toContain('Raise support requests quickly');
  });

  it('should contain Faster Resolution benefit', () => {
    const benefit = component.benefits[1];

    expect(benefit.icon).toBe('⚡');
    expect(benefit.title).toBe('Faster Resolution');
    expect(benefit.description).toContain('assigned to the right support agents');
  });

  it('should contain Track Every Request benefit', () => {
    const benefit = component.benefits[2];

    expect(benefit.icon).toBe('📊');
    expect(benefit.title).toBe('Track Every Request');
    expect(benefit.description).toContain('ticket progress');
  });

  it('should have all required properties for every benefit', () => {
    component.benefits.forEach((benefit) => {
      expect(benefit.icon).toBeTruthy();
      expect(benefit.title).toBeTruthy();
      expect(benefit.description).toBeTruthy();
    });
  });

  it('should render all benefit titles in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Easy Ticket Creation');
    expect(compiled.textContent).toContain('Faster Resolution');
    expect(compiled.textContent).toContain('Track Every Request');
  });

  it('should render all benefit icons in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('🎫');
    expect(compiled.textContent).toContain('⚡');
    expect(compiled.textContent).toContain('📊');
  });

  it('should render all benefit descriptions in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain(
      'Raise support requests quickly and share all the details your support team needs.'
    );

    expect(compiled.textContent).toContain(
      'Tickets are assigned to the right support agents for efficient problem solving.'
    );

    expect(compiled.textContent).toContain(
      'Stay updated on ticket progress, priority and resolution status in one place.'
    );
  });
});
