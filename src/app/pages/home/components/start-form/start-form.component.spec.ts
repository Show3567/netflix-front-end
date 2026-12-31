import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthService } from 'src/app/services/auth/auth.service';
import { StartFormComponent } from './start-form.component';

describe('StartFormComponent', () => {
  const create = (isLoggedIn: boolean) => {
    const auth = {
      isLoggedIn: signal(isLoggedIn),
      addUserInfo: jasmine.createSpy('addUserInfo'),
    };
    TestBed.configureTestingModule({
      imports: [StartFormComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const fixture = TestBed.createComponent(StartFormComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { auth, navigate, fixture, element };
  };

  it('does not ask members for an email', () => {
    const { element } = create(true);
    expect(element.querySelector('form')).toBeNull();
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/browse');
  });

  it('stays and explains when the email is wrong', () => {
    const { fixture, element, navigate } = create(false);
    fixture.componentInstance.email.setValue('nope');
    element.querySelector<HTMLButtonElement>('.start_btn')!.click();
    fixture.detectChanges();
    expect(navigate).not.toHaveBeenCalled();
    expect(element.querySelector('[role=alert]')?.textContent).toContain(
      'valid email',
    );
  });

  it('takes a good email along to the sign up', () => {
    const { fixture, element, navigate, auth } = create(false);
    fixture.componentInstance.email.setValue('a@b.co');
    element.querySelector<HTMLButtonElement>('.start_btn')!.click();
    expect(auth.addUserInfo).toHaveBeenCalledOnceWith({ email: 'a@b.co' });
    expect(navigate).toHaveBeenCalledOnceWith(['/register/step1']);
  });
});
