import { Fields, RecordDrawer } from './ui/RecordDrawer';
import { Radio } from 'lucide-react';
import type { LicensedVehicle } from '@shared/types';
export function TrackerDetails({
  details,
  close,
  edit,
  toggle,
}: {
  details: LicensedVehicle;
  close: () => void;
  edit: () => void;
  toggle?: () => void;
}) {
  return (
    <RecordDrawer
      identity={
        <span className="record-icon">
          <Radio size={26} />
        </span>
      }
      title={details.registrationNumber}
      close={close}
      sections={{
        Tracker: (
          <Fields
            items={{
              Label: details.vehicleLabel,
              'Tracker ID': details.vehicleId,
              Fleet: details.fleetName,
              Registered: details.createdAt.slice(0, 10),
              Status: details.status,
              Phone: details.paired ? 'Paired' : 'Unpaired',
            }}
          />
        ),
        Contact: (
          <Fields items={{ Contact: details.driverName || 'Unassigned', Phone: details.driverPhone }} />
        ),
      }}
    >
      <button
        className="quiet"
        onClick={() => {
          edit();
          close();
        }}
      >
        Edit tracker
      </button>
      <a className="primary" href={'/fleet?vehicle=' + encodeURIComponent(details.vehicleId) + '#live'}>
        View map and route
      </a>
      {toggle && (
        <button
          className="quiet"
          onClick={() => {
            close();
            toggle();
          }}
        >
          {details.status === 'active' ? 'Deactivate' : 'Activate'}
        </button>
      )}
    </RecordDrawer>
  );
}
