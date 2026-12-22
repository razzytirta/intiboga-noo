import {NextResponse} from 'next/server';
import {getAuthenticatedContext} from '../../../lib/supabase-auth';

export async function GET(){
  try{const {profile,admin}=await getAuthenticatedContext();
    const q=admin.from('noo_outlet_change_requests').select('*,noo_outlets(customer_name,owner_name,phone,payment,requested_credit_limit,noo_batches(branch_id,salesman_id,salesmen(salesman_name),branches(branch_name,workplace_code)))').order('created_at',{ascending:false});
    const scoped=['SALES_MANAGER','GENERAL_MANAGER','ADMIN'].includes(profile.role)?q.eq('status',profile.role==='SALES_MANAGER'?'SM_REVIEW':'GM_REVIEW'):q.eq('requested_by',profile.id);
    const {data,error}=await scoped;if(error)throw error;return NextResponse.json({data:data||[]});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Gagal membaca perubahan outlet'},{status:400})}
}

export async function POST(req:Request){
  try{const {profile,admin}=await getAuthenticatedContext();if(!['SUPERVISOR_SALES','ADMIN'].includes(profile.role))return NextResponse.json({error:'Hanya Supervisor atau Admin yang dapat mengajukan perubahan'},{status:403});const b=await req.json();if(!b.customer_number||!b.customer_name||!b.change_type||!b.reason?.trim())return NextResponse.json({error:'Kode customer, nama customer, tipe perubahan, dan alasan wajib diisi'},{status:400});const proposed=b.proposed_changes||{value:b.value};if(b.change_type==='DATA'&&!proposed.customer_name&&!proposed.owner_name&&!proposed.address)proposed.customer_name=proposed.value;if(b.change_type==='PAYMENT'&&!proposed.payment)proposed.payment=String(proposed.value||'').toUpperCase();if(b.change_type==='CREDIT_LIMIT'&&!proposed.limit)proposed.limit=proposed.value;const {data,error}=await admin.from('noo_outlet_change_requests').insert({outlet_id:null,customer_number:b.customer_number,customer_name:b.customer_name,old_value:b.old_value||null,new_value:b.new_value||proposed.value||null,requested_by:profile.id,change_type:b.change_type,proposed_changes:proposed,reason:b.reason.trim(),status:'SM_REVIEW',evidence_path:b.evidence_path||null}).select().single();if(error)throw error;await admin.from('noo_activity_logs').insert({user_id:profile.id,action:'CREATE_CHANGE_REQUEST',entity_type:'noo_outlet_change_requests',entity_id:data.id,new_value:data});return NextResponse.json({data},{status:201});
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Gagal membuat perubahan outlet'},{status:400})}
}
