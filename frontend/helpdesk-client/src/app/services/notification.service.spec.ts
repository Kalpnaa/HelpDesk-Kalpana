import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = new NotificationService();
  });

  it('should publish an error notification', (done) => {
    service.showError('Something went wrong.');

    service.notification$.subscribe(notification => {
      if (notification) {
        expect(notification.type).toBe('error');
        expect(notification.message).toBe('Something went wrong.');
        done();
      }
    });
  });

  it('should dismiss the current notification', (done) => {
    service.showError('Test error');
    service.dismiss();

    service.notification$.subscribe(notification => {
      expect(notification).toBeNull();
      done();
    });
  });

  it('should publish a success notification', (done) => {
    service.showSuccess('Ticket created successfully.');

    service.notification$.subscribe(notification => {
      if (notification) {
        expect(notification.type).toBe('success');
        expect(notification.message)
          .toBe('Ticket created successfully.');
        done();
      }
    });
  });
});