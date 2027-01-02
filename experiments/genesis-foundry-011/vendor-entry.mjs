import {createNoise2D} from 'simplex-noise';
import Delaunator from 'delaunator';
import * as G from 'graphology';
import * as S from 'graphology-shortest-path';
import {createMachine,createActor} from 'xstate';
import * as Y from 'yjs';
export {createNoise2D,Delaunator,createMachine,createActor,Y};
export const UndirectedGraph=G.UndirectedGraph || G.default.UndirectedGraph;
export const shortestPath=(S.dijkstra||S.default.dijkstra).bidirectional;
