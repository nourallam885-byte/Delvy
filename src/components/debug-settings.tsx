
'use client';

import { useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';

export function DebugSettings({ branchId }: { branchId: string }) {
    const [log, setLog] = useState<string[]>([]);

    const addLog = (msg: string) => setLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);

    const testWrite = async () => {
        addLog(`Trying to write to path: branches/${branchId}/settings/site`);
        try {
            const ref = doc(db, `branches/${branchId}/settings`, 'site');
            await setDoc(ref, { test: 'debug_value', timestamp: Date.now() }, { merge: true });
            addLog('Write SUCCESS!');
        } catch (e: any) {
            addLog(`Write FAILED: ${e.message}`);
            console.error(e);
        }
    };

    const testRead = async () => {
        addLog(`Trying to read from path: branches/${branchId}/settings/site`);
        try {
            const ref = doc(db, `branches/${branchId}/settings`, 'site');
            const snap = await getDoc(ref);
            if (snap.exists()) {
                addLog(`Read SUCCESS! Data: ${JSON.stringify(snap.data())}`);
            } else {
                addLog('Read SUCCESS but Document does NOT exist.');
            }
        } catch (e: any) {
            addLog(`Read FAILED: ${e.message}`);
            console.error(e);
        }
    };

    return (
        <div className="p-4 border border-red-500 m-4 rounded bg-red-50">
            <h3 className="font-bold text-red-700">DEBUG PANEL</h3>
            <p>Branch ID: <strong>{branchId}</strong></p>
            <div className="flex gap-2 my-2">
                <Button onClick={testWrite}>Test Write</Button>
                <Button onClick={testRead} variant="outline">Test Read</Button>
            </div>
            <div className="bg-black text-white p-2 rounded text-xs font-mono h-40 overflow-auto">
                {log.map((l, i) => <div key={i}>{l}</div>)}
            </div>
        </div>
    );
}
