import { Component } from '@angular/core';
import { HttpTrackingStreamComponent } from './http-tracking-stream/http-tracking-stream.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HttpTrackingStreamComponent],
  template: `<app-http-tracking-stream></app-http-tracking-stream>`,
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  title = 'tracking-app';
}
