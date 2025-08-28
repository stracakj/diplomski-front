import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HttpTrackingStreamComponent } from './http-tracking-stream.component';

describe('HttpTrackingStreamComponent', () => {
  let component: HttpTrackingStreamComponent;
  let fixture: ComponentFixture<HttpTrackingStreamComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HttpTrackingStreamComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HttpTrackingStreamComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
