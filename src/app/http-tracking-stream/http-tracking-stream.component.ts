import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface CameraStream {
  id: number;
  name: string;
  port: number;
  serverUrl: string;
  streamUrl: string;
  isConnected: boolean;
  frameCount: number;
  currentTime: Date;
  connectionStatus: string;
  loadingMessage: string;
  startTime: Date | null;
}

@Component({
  selector: 'app-http-tracking-stream',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './http-tracking-stream.component.html',
  styleUrls: ['./http-tracking-stream.component.css'],
})
export class HttpTrackingStreamComponent implements OnInit, OnDestroy {
  @ViewChild('streamImage1') imageRef1!: ElementRef<HTMLImageElement>;
  @ViewChild('streamImage2') imageRef2!: ElementRef<HTMLImageElement>;

  cameras: CameraStream[] = [
    {
      id: 1,
      name: 'Camera 1 - Main Area',
      port: 8081,
      serverUrl: 'http://localhost:8081',
      streamUrl: '',
      isConnected: false,
      frameCount: 0,
      currentTime: new Date(),
      connectionStatus: 'Disconnected',
      loadingMessage: 'Initializing...',
      startTime: null,
    },
    {
      id: 2,
      name: 'Camera 2 - Secondary Area',
      port: 8082,
      serverUrl: 'http://localhost:8082',
      streamUrl: '',
      isConnected: false,
      frameCount: 0,
      currentTime: new Date(),
      connectionStatus: 'Disconnected',
      loadingMessage: 'Initializing...',
      startTime: null,
    },
  ];

  selectedStreamType = 'mjpeg';
  autoReconnect = true;

  private systemStartTime = new Date();
  private timeInterval: any;
  private reconnectTimeouts: Map<number, any> = new Map();
  private pollingIntervals: Map<number, any> = new Map();

  ngOnInit(): void {
    this.updateAllStreamUrls();
    this.startTimeUpdater();
    this.connectAllCameras();
  }

  ngOnDestroy(): void {
    this.stopAllStreams();
    this.clearTimers();
  }

  private startTimeUpdater(): void {
    this.timeInterval = setInterval(() => {
      this.cameras.forEach((camera) => {
        camera.currentTime = new Date();
      });
    }, 1000);
  }

  private clearTimers(): void {
    if (this.timeInterval) clearInterval(this.timeInterval);
    this.reconnectTimeouts.forEach((timeout) => clearTimeout(timeout));
    this.pollingIntervals.forEach((interval) => clearInterval(interval));
    this.reconnectTimeouts.clear();
    this.pollingIntervals.clear();
  }

  updateAllStreamUrls(): void {
    this.cameras.forEach((camera) => {
      if (this.selectedStreamType === 'mjpeg') {
        camera.streamUrl = `${camera.serverUrl}/stream.mjpg`;
      } else {
        camera.streamUrl = `${camera.serverUrl}/latest.jpg`;
      }
    });
  }

  connectAllCameras(): void {
    this.cameras.forEach((camera) => {
      this.startCameraStream(camera);
    });
  }

  startCameraStream(camera: CameraStream): void {
    camera.loadingMessage = 'Connecting to tracking stream...';
    camera.connectionStatus = 'Connecting';
    this.updateAllStreamUrls();

    if (this.selectedStreamType === 'latest') {
      this.startPolling(camera);
    } else {
      this.checkConnection(camera);
    }
  }

  private startPolling(camera: CameraStream): void {
    const interval = setInterval(() => {
      const timestampedUrl = `${camera.serverUrl}/latest.jpg?t=${Date.now()}`;
      camera.streamUrl = timestampedUrl;
    }, 100);
    this.pollingIntervals.set(camera.id, interval);
  }

  private checkConnection(camera: CameraStream): void {
    const testImg = new Image();
    testImg.onload = () => {
      if (!camera.isConnected) {
        this.onImageLoad(camera);
      }
    };
    testImg.onerror = () => {
      this.onImageError(camera);
    };
    testImg.src = `${camera.serverUrl}/latest.jpg?t=${Date.now()}`;
  }

  stopAllStreams(): void {
    this.cameras.forEach((camera) => {
      this.stopCameraStream(camera);
    });
  }

  stopCameraStream(camera: CameraStream): void {
    camera.isConnected = false;
    camera.connectionStatus = 'Disconnected';
    camera.startTime = null;

    const timeout = this.reconnectTimeouts.get(camera.id);
    if (timeout) {
      clearTimeout(timeout);
      this.reconnectTimeouts.delete(camera.id);
    }

    const interval = this.pollingIntervals.get(camera.id);
    if (interval) {
      clearInterval(interval);
      this.pollingIntervals.delete(camera.id);
    }
  }

  onImageLoad(camera: CameraStream): void {
    if (!camera.isConnected) {
      camera.isConnected = true;
      camera.connectionStatus = 'Connected';
      camera.loadingMessage = 'Stream active';
      camera.startTime = new Date();
      console.log(`✅ Connected to ${camera.name}`);
    }
    camera.frameCount++;
  }

  onImageError(camera: CameraStream): void {
    if (camera.isConnected) {
      camera.isConnected = false;
      camera.connectionStatus = 'Error';
      camera.loadingMessage = 'Connection lost';
      console.log(`❌ ${camera.name} connection error`);

      if (this.autoReconnect) {
        camera.loadingMessage = 'Auto-reconnecting in 3 seconds...';
        const timeout = setTimeout(() => {
          this.reconnectCamera(camera);
        }, 3000);
        this.reconnectTimeouts.set(camera.id, timeout);
      }
    }
  }

  reconnectCamera(camera: CameraStream): void {
    console.log(`🔄 Reconnecting ${camera.name}...`);
    this.stopCameraStream(camera);
    setTimeout(() => {
      this.startCameraStream(camera);
    }, 1000);
  }

  captureFrame(camera: CameraStream): void {
    if (camera.isConnected) {
      const canvas = document.createElement('canvas');
      const img =
        camera.id === 1
          ? this.imageRef1?.nativeElement
          : this.imageRef2?.nativeElement;

      if (img) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);

        const link = document.createElement('a');
        link.download = `camera_${camera.id}_${Date.now()}.png`;
        link.href = canvas.toDataURL();
        link.click();

        console.log(`📸 Frame captured from ${camera.name}!`);
      }
    }
  }

  captureAllFrames(): void {
    this.cameras
      .filter((c) => c.isConnected)
      .forEach((camera) => {
        this.captureFrame(camera);
      });
  }

  toggleCameraFullscreen(cameraIndex: number): void {
    const img =
      cameraIndex === 0
        ? this.imageRef1?.nativeElement
        : this.imageRef2?.nativeElement;
    if (img && this.cameras[cameraIndex].isConnected) {
      if (!document.fullscreenElement) {
        img.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  }

  toggleFullscreen(): void {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }

  openCameraTestPage(camera: CameraStream): void {
    window.open(camera.serverUrl, '_blank');
  }

  openAllTestPages(): void {
    this.cameras.forEach((camera) => {
      this.openCameraTestPage(camera);
    });
  }

  areAllConnected(): boolean {
    return this.cameras.every((c) => c.isConnected);
  }

  isAnyConnected(): boolean {
    return this.cameras.some((c) => c.isConnected);
  }

  getTotalFrames(): number {
    return this.cameras.reduce((total, camera) => total + camera.frameCount, 0);
  }

  getSystemStatus(): string {
    const connected = this.cameras.filter((c) => c.isConnected).length;
    const total = this.cameras.length;

    if (connected === 0) return 'ALL OFFLINE';
    if (connected === total) return 'ALL ONLINE';
    return `${connected}/${total} ONLINE`;
  }

  getSystemStatusClass(): string {
    const connected = this.cameras.filter((c) => c.isConnected).length;
    const total = this.cameras.length;

    if (connected === 0) return 'offline';
    if (connected === total) return 'online';
    return 'partial';
  }

  getSystemUptime(): string {
    const now = new Date();
    const diff = Math.floor(
      (now.getTime() - this.systemStartTime.getTime()) / 1000
    );

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = diff % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}
