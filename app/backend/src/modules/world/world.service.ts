import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../../../../data');

@Injectable()
export class WorldService {
  /** Get merged world context for a location */
  async getWorldContext(locationId: string): Promise<any> {
    const basePath = path.join(DATA_DIR, 'world', 'world_base.json');
    const statePath = path.join(DATA_DIR, 'world', 'world_state.json');

    let base = {};
    let state = {};

    try { base = JSON.parse(fs.readFileSync(basePath, 'utf-8')); } catch { /* no base yet */ }
    try { state = JSON.parse(fs.readFileSync(statePath, 'utf-8')); } catch { /* no state yet */ }

    // Try different Azgaar key structures
    const features = base['features'] || base['pack']?.cells || [];
    const location = (Array.isArray(features) ? features : []).find(
      (f: any) => f.id === locationId || f.name === locationId || f.i === locationId
    ) || {};

    const override = state['locations']?.[locationId] || {};

    return {
      id: locationId,
      name: location.name || locationId,
      type: location.type || 'unknown',
      ...location,
      ...override,
    };
  }

  /** Get world SVG path */
  getWorldSVGPath(): string | null {
    const svgPath = path.join(DATA_DIR, 'world', 'world.svg');
    if (fs.existsSync(svgPath)) return svgPath;
    return null;
  }

  /** Get full world base data */
  getWorldBase(): any {
    const basePath = path.join(DATA_DIR, 'world', 'world_base.json');
    try {
      return JSON.parse(fs.readFileSync(basePath, 'utf-8'));
    } catch {
      return null;
    }
  }

  /** Get world state (mutable delta) */
  getWorldState(): any {
    const statePath = path.join(DATA_DIR, 'world', 'world_state.json');
    try {
      return JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    } catch {
      return {
        lastUpdated: null,
        locations: {},
        npcs: {},
        factions: {},
        activeEvents: [],
      };
    }
  }

  /** Update world state */
  async updateWorldState(updates: any): Promise<void> {
    const statePath = path.join(DATA_DIR, 'world', 'world_state.json');
    const current = this.getWorldState();
    const merged = { ...current, ...updates, lastUpdated: new Date().toISOString() };
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(merged, null, 2));
  }

  /** Get world SVG (serve file) */
  async serveWorldSVG(): Promise<Buffer | null> {
    const svgPath = this.getWorldSVGPath();
    if (!svgPath) return null;
    return fs.readFileSync(svgPath);
  }
}
