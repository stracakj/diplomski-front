import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
// Remove the HttpTrackingStreamComponent import from here

@NgModule({
  declarations: [
    AppComponent,
    // Don't declare HttpTrackingStreamComponent here since it's standalone
  ],
  imports: [BrowserModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
