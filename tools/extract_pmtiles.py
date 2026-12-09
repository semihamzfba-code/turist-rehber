#!/usr/bin/env python3
"""Extract a bounding box from a remote Protomaps PMTiles build into a small local PMTiles file.

Dev-time tool (not used by the app at runtime). It reads the remote archive with HTTP range requests,
so nothing large is downloaded. Requires: pip install pmtiles requests

Example (Antalya region, zoom 0-12):
  python3 tools/extract_pmtiles.py https://build.protomaps.com/20261208.pmtiles \
      public/data/map/antalya.pmtiles --bbox 29.3 36.0 32.0 37.4 --maxzoom 12

Map data © OpenStreetMap contributors (ODbL). Basemap tiles are produced by Protomaps.
"""
import argparse
import bisect
import gzip
import json
import math
import sys

import requests
from pmtiles.tile import Compression, Entry, deserialize_directory, deserialize_header, zxy_to_tileid
from pmtiles.writer import write


def lonlat_to_tile(lon, lat, z):
    n = 2 ** z
    x = int((lon + 180.0) / 360.0 * n)
    lat_r = math.radians(lat)
    y = int((1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n)
    return max(0, min(n - 1, x)), max(0, min(n - 1, y))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('url')
    ap.add_argument('out')
    ap.add_argument('--bbox', nargs=4, type=float, required=True, metavar=('W', 'S', 'E', 'N'))
    ap.add_argument('--maxzoom', type=int, default=12)
    args = ap.parse_args()
    w, s, e, n = args.bbox

    sess = requests.Session()

    def get(offset, length):
        for attempt in range(5):
            try:
                r = sess.get(args.url, headers={'Range': f'bytes={offset}-{offset + length - 1}'}, timeout=60)
                if r.status_code == 206 and len(r.content) == length:
                    return r.content
            except requests.RequestException:
                pass
        raise RuntimeError(f'range request failed at {offset}+{length}')

    header = deserialize_header(get(0, 127))
    gz = header['internal_compression'] == Compression.GZIP
    unpack = (lambda b: gzip.decompress(b)) if gz else (lambda b: b)
    assert header['tile_compression'] == Compression.GZIP

    wanted = []
    for z in range(0, args.maxzoom + 1):
        x0, y1 = lonlat_to_tile(w, s, z)
        x1, y0 = lonlat_to_tile(e, n, z)
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                wanted.append(zxy_to_tileid(z, x, y))
    wanted.sort()
    wanted_set = set(wanted)
    print(f'{len(wanted)} candidate tiles up to z{args.maxzoom}', file=sys.stderr)

    found = {}  # tile_id -> (offset, length)

    def walk(dir_offset, dir_length):
        entries = deserialize_directory(get(dir_offset, dir_length))
        for i, ent in enumerate(entries):
            nxt = entries[i + 1].tile_id if i + 1 < len(entries) else None
            if ent.run_length > 0:
                for k in range(ent.run_length):
                    tid = ent.tile_id + k
                    if tid in wanted_set:
                        found[tid] = (ent.offset, ent.length)
            else:
                lo = bisect.bisect_left(wanted, ent.tile_id)
                if lo < len(wanted) and (nxt is None or wanted[lo] < nxt):
                    walk(header['leaf_directory_offset'] + ent.offset, ent.length)

    walk(header['root_offset'], header['root_length'])
    print(f'{len(found)} tiles present', file=sys.stderr)

    cache = {}
    with write(args.out) as writer:
        for count, tid in enumerate(sorted(found), 1):
            off, length = found[tid]
            key = (off, length)
            if key not in cache:
                cache = {key: get(header['tile_data_offset'] + off, length)}  # keep only the last tile in memory
            writer.write_tile(tid, cache[key])
            if count % 500 == 0:
                print(f'  {count}/{len(found)}', file=sys.stderr)
        meta = {
            'name': 'Antalya region',
            'description': 'Extract of the Protomaps basemap (OpenStreetMap data)',
            'attribution': '© OpenStreetMap contributors',
        }
        for k in ('vector_layers', 'version'):
            pass
        src = json.loads(unpack(get(header['metadata_offset'], header['metadata_length'])))
        for k in ('vector_layers', 'planetiler:osm:osmosisreplicationtime', 'planetiler:version'):
            if k in src:
                meta[k] = src[k]
        out_header = {
            'version': 3,
            'tile_compression': Compression.GZIP,
            'internal_compression': Compression.GZIP,
            'tile_type': header['tile_type'],
            'min_zoom': 0,
            'max_zoom': args.maxzoom,
            'min_lon_e7': int(w * 1e7), 'min_lat_e7': int(s * 1e7),
            'max_lon_e7': int(e * 1e7), 'max_lat_e7': int(n * 1e7),
            'center_zoom': 9,
            'center_lon_e7': int((w + e) / 2 * 1e7), 'center_lat_e7': int((s + n) / 2 * 1e7),
        }
        writer.finalize(out_header, meta)
    print('done', file=sys.stderr)


if __name__ == '__main__':
    main()
