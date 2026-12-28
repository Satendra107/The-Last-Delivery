import * as THREE from 'three';
import { damp } from '../core/math.js';
import { applyZoom, createFollowState, isoOffset, orthoFrustum, stepFollow } from './cameraMath.js';

export class IsoCamera {
  constructor(config, start) {
    this.config = config;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, config.near, config.far);
    this.offset = isoOffset(config.distance, config.azimuth, config.elevation);
    this.follow = createFollowState(start.x, start.z);
    this.targetZoom = config.zoom.initial;
    this.camera.zoom = config.zoom.initial;

    // The viewing angle never changes: aim once, then only translate.
    this.camera.position.set(this.offset.x, this.offset.y, this.offset.z);
    this.camera.lookAt(0, 0, 0);
    this.place();
  }

  get focus() {
    return this.follow;
  }

  /** Metres from the focus to the far corner of the ground on screen. */
  get viewRadius() {
    const { left, right, top, bottom, zoom } = this.camera;
    const across = (right - left) / 2 / zoom;
    const along = (top - bottom) / 2 / zoom / Math.sin(this.config.elevation);
    return Math.hypot(across, along);
  }

  resize(width, height) {
    Object.assign(this.camera, orthoFrustum(width, height, this.config.viewHeight));
    this.camera.updateProjectionMatrix();
  }

  zoomBy(notches) {
    this.targetZoom = applyZoom(this.targetZoom, notches, this.config.zoom);
  }

  update(target, velocity, dt) {
    stepFollow(this.follow, target, velocity, this.config, dt);
    this.camera.zoom = damp(this.camera.zoom, this.targetZoom, this.config.zoom.smoothing, dt);
    this.camera.updateProjectionMatrix();
    this.place();
  }

  snapTo(target) {
    this.follow = createFollowState(target.x, target.z);
    this.place();
  }

  place() {
    this.camera.position.set(
      this.follow.x + this.offset.x,
      this.offset.y,
      this.follow.z + this.offset.z,
    );
  }
}
