package com.dystoffline.mobilecutpro;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.app.RecoverableSecurityException;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.IntentSender;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "GallerySaver",
    permissions = {
        @Permission(
            alias = "legacyStorage",
            strings = {
                Manifest.permission.READ_EXTERNAL_STORAGE,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            }
        ),
        @Permission(
            alias = "mediaVideo",
            strings = {
                Manifest.permission.READ_MEDIA_VIDEO
            }
        )
    }
)
public class GallerySaverPlugin extends Plugin {
    private static final String TAG = "MobileCutGallery";
    private static final String ALBUM_NAME = "MobileCutPro";

    private static class SaveSession {
        String id;
        Uri uri;
        File legacyFile;
        OutputStream outputStream;
        String displayName;
        String mimeType;
        long bytesWritten = 0;
    }

    private final Map<String, SaveSession> sessions = new ConcurrentHashMap<>();
    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();
    private ActivityResultLauncher<IntentSenderRequest> deleteLauncher;
    private Uri pendingDeleteUri = null;
    private PluginCall pendingDeleteCall = null;

    @Override
    public void load() {
        super.load();
        if (getActivity() != null) {
            deleteLauncher = getActivity().getActivityResultRegistry().register(
                "mcp_gallery_delete_launcher",
                new ActivityResultContracts.StartIntentSenderForResult(),
                result -> {
                    PluginCall activeCall = pendingDeleteCall;
                    Uri uri = pendingDeleteUri;
                    pendingDeleteCall = null;
                    pendingDeleteUri = null;
                    if (activeCall == null) return;
                    if (result.getResultCode() == Activity.RESULT_OK) {
                        boolean ok = true;
                        if (Build.VERSION.SDK_INT == Build.VERSION_CODES.Q && uri != null) {
                            try {
                                ok = getContext().getContentResolver().delete(uri, null, null) > 0;
                            } catch (Exception ignored) { ok = false; }
                        }
                        JSObject ret = new JSObject();
                        ret.put("deleted", ok);
                        activeCall.resolve(ret);
                    } else {
                        JSObject ret = new JSObject();
                        ret.put("deleted", false);
                        ret.put("cancelled", true);
                        activeCall.resolve(ret);
                    }
                }
            );
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (deleteLauncher != null) {
            try { deleteLauncher.unregister(); } catch (Exception ignored) {}
            deleteLauncher = null;
        }
        for (SaveSession s : sessions.values()) {
            try { if (s.outputStream != null) s.outputStream.close(); } catch (Exception ignored) {}
        }
        sessions.clear();
        ioExecutor.shutdownNow();
        super.handleOnDestroy();
    }

    private boolean hasLegacyWritePermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) return true;
        return getPermissionState("legacyStorage") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void requestGalleryPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getPermissionState("mediaVideo") == PermissionState.GRANTED) {
                JSObject ret = new JSObject();
                ret.put("granted", true);
                call.resolve(ret);
            } else {
                requestPermissionForAlias("mediaVideo", call, "mediaPermCallback");
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
        } else {
            if (hasLegacyWritePermission()) {
                JSObject ret = new JSObject();
                ret.put("granted", true);
                call.resolve(ret);
            } else {
                requestPermissionForAlias("legacyStorage", call, "legacyPermCallback");
            }
        }
    }

    @PermissionCallback
    private void mediaPermCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("mediaVideo") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PermissionCallback
    private void legacyPermCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasLegacyWritePermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void beginVideoSave(PluginCall call) {
        if (!hasLegacyWritePermission()) {
            requestPermissionForAlias("legacyStorage", call, "beginSaveAfterPerm");
            return;
        }
        doBeginVideoSave(call);
    }

    @PermissionCallback
    private void beginSaveAfterPerm(PluginCall call) {
        if (!hasLegacyWritePermission()) {
            call.reject("Storage permission denied. Allow storage permission to save videos to Gallery.");
            return;
        }
        doBeginVideoSave(call);
    }

    private void doBeginVideoSave(PluginCall call) {
        String rawName = call.getString("filename", "MobileCutPro_" + System.currentTimeMillis() + ".mp4");
        String mimeType = call.getString("mimeType", "video/mp4");
        if (mimeType == null || mimeType.trim().isEmpty()) mimeType = "video/mp4";
        final String finalMime = mimeType.split(";")[0].trim();
        final String safeName = rawName.replaceAll("[^a-zA-Z0-9._-]", "_");

        ioExecutor.execute(() -> {
            try {
                SaveSession session = new SaveSession();
                session.id = UUID.randomUUID().toString();
                session.displayName = safeName;
                session.mimeType = finalMime;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContext().getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Video.Media.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Video.Media.MIME_TYPE, finalMime);
                    values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/" + ALBUM_NAME);
                    values.put(MediaStore.Video.Media.IS_PENDING, 1);

                    Uri collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                    Uri itemUri = resolver.insert(collection, values);
                    if (itemUri == null) {
                        call.reject("Failed to create MediaStore entry.");
                        return;
                    }
                    OutputStream os = resolver.openOutputStream(itemUri, "w");
                    if (os == null) {
                        resolver.delete(itemUri, null, null);
                        call.reject("Failed to open Gallery output stream.");
                        return;
                    }
                    session.uri = itemUri;
                    session.outputStream = new BufferedOutputStream(os, 65536);
                } else {
                    File moviesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES);
                    File albumDir = new File(moviesDir, ALBUM_NAME);
                    if (!albumDir.exists() && !albumDir.mkdirs()) {
                        call.reject("Could not create Movies/MobileCutPro folder.");
                        return;
                    }
                    File outFile = new File(albumDir, safeName);
                    session.legacyFile = outFile;
                    session.uri = Uri.fromFile(outFile);
                    session.outputStream = new BufferedOutputStream(new FileOutputStream(outFile), 65536);
                }

                sessions.put(session.id, session);
                JSObject ret = new JSObject();
                ret.put("sessionId", session.id);
                ret.put("uri", session.uri.toString());
                ret.put("displayName", session.displayName);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "beginVideoSave error", e);
                call.reject("Gallery save start failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void appendVideoChunk(PluginCall call) {
        String sessionId = call.getString("sessionId");
        String base64Chunk = call.getString("base64Chunk");
        if (sessionId == null || base64Chunk == null) {
            call.reject("Missing sessionId or base64Chunk.");
            return;
        }
        SaveSession session = sessions.get(sessionId);
        if (session == null || session.outputStream == null) {
            call.reject("Invalid save session.");
            return;
        }
        ioExecutor.execute(() -> {
            try {
                byte[] bytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                session.outputStream.write(bytes);
                session.bytesWritten += bytes.length;
                JSObject ret = new JSObject();
                ret.put("bytesWritten", session.bytesWritten);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "appendVideoChunk error", e);
                call.reject("Chunk write failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void finishVideoSave(PluginCall call) {
        String sessionId = call.getString("sessionId");
        SaveSession session = sessionId != null ? sessions.remove(sessionId) : null;
        if (session == null) {
            call.reject("Save session not found.");
            return;
        }
        ioExecutor.execute(() -> {
            try {
                session.outputStream.flush();
                session.outputStream.close();
                session.outputStream = null;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues doneValues = new ContentValues();
                    doneValues.put(MediaStore.Video.Media.IS_PENDING, 0);
                    doneValues.put(MediaStore.Video.Media.SIZE, session.bytesWritten);
                    getContext().getContentResolver().update(session.uri, doneValues, null, null);
                } else if (session.legacyFile != null) {
                    MediaScannerConnection.scanFile(
                        getContext(),
                        new String[]{ session.legacyFile.getAbsolutePath() },
                        new String[]{ session.mimeType },
                        null
                    );
                }

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("uri", session.uri.toString());
                ret.put("name", session.displayName);
                ret.put("size", session.bytesWritten);
                ret.put("mimeType", session.mimeType);
                ret.put("album", "Movies/" + ALBUM_NAME);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "finishVideoSave error", e);
                call.reject("Failed to finalize video: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void abortVideoSave(PluginCall call) {
        String sessionId = call.getString("sessionId");
        SaveSession session = sessionId != null ? sessions.remove(sessionId) : null;
        ioExecutor.execute(() -> {
            if (session != null) {
                try { if (session.outputStream != null) session.outputStream.close(); } catch (Exception ignored) {}
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && session.uri != null) {
                        getContext().getContentResolver().delete(session.uri, null, null);
                    } else if (session.legacyFile != null && session.legacyFile.exists()) {
                        session.legacyFile.delete();
                    }
                } catch (Exception ignored) {}
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void listSavedVideos(PluginCall call) {
        ioExecutor.execute(() -> {
            JSArray videos = new JSArray();
            ContentResolver resolver = getContext().getContentResolver();
            Uri collection = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                : MediaStore.Video.Media.EXTERNAL_CONTENT_URI;

            String[] projection = new String[]{
                MediaStore.Video.Media._ID,
                MediaStore.Video.Media.DISPLAY_NAME,
                MediaStore.Video.Media.SIZE,
                MediaStore.Video.Media.DURATION,
                MediaStore.Video.Media.DATE_ADDED,
                MediaStore.Video.Media.MIME_TYPE,
                MediaStore.Video.Media.WIDTH,
                MediaStore.Video.Media.HEIGHT
            };

            String selection;
            String[] selectionArgs;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                selection = MediaStore.Video.Media.RELATIVE_PATH + " LIKE ?";
                selectionArgs = new String[]{ "%" + ALBUM_NAME + "%" };
            } else {
                selection = MediaStore.Video.Media.DATA + " LIKE ?";
                selectionArgs = new String[]{ "%/" + ALBUM_NAME + "/%" };
            }

            String sortOrder = MediaStore.Video.Media.DATE_ADDED + " DESC";

            try (Cursor cursor = resolver.query(collection, projection, selection, selectionArgs, sortOrder)) {
                if (cursor != null) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media._ID);
                    int nameCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DISPLAY_NAME);
                    int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.SIZE);
                    int durCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION);
                    int dateCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_ADDED);
                    int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.MIME_TYPE);
                    int wCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.WIDTH);
                    int hCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.HEIGHT);

                    int count = 0;
                    while (cursor.moveToNext() && count < 100) {
                        long id = cursor.getLong(idCol);
                        Uri uri = ContentUris.withAppendedId(collection, id);
                        JSObject item = new JSObject();
                        item.put("id", String.valueOf(id));
                        item.put("uri", uri.toString());
                        item.put("name", cursor.getString(nameCol));
                        item.put("size", cursor.getLong(sizeCol));
                        item.put("duration", cursor.getLong(durCol));
                        item.put("dateAdded", cursor.getLong(dateCol) * 1000L);
                        item.put("mimeType", cursor.getString(mimeCol));
                        item.put("width", cursor.getInt(wCol));
                        item.put("height", cursor.getInt(hCol));
                        if (count < 24) {
                            String thumb = extractThumbnailBase64(uri);
                            if (thumb != null) item.put("thumbnail", thumb);
                        }
                        videos.put(item);
                        count++;
                    }
                }
                JSObject ret = new JSObject();
                ret.put("videos", videos);
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "listSavedVideos error", e);
                JSObject ret = new JSObject();
                ret.put("videos", videos);
                ret.put("error", e.getMessage());
                call.resolve(ret);
            }
        });
    }

    private String extractThumbnailBase64(Uri uri) {
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(getContext(), uri);
            Bitmap bmp = mmr.getFrameAtTime(0, MediaMetadataRetriever.OPTION_CLOSEST_SYNC);
            if (bmp == null) return null;
            int targetW = 180;
            int targetH = Math.max(100, (int) ((bmp.getHeight() / (float) Math.max(1, bmp.getWidth())) * targetW));
            Bitmap scaled = Bitmap.createScaledBitmap(bmp, targetW, targetH, true);
            if (scaled != bmp) bmp.recycle();
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            scaled.compress(Bitmap.CompressFormat.JPEG, 70, baos);
            scaled.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        } finally {
            try { mmr.release(); } catch (Exception ignored) {}
        }
    }

    @PluginMethod
    public void deleteSavedVideo(PluginCall call) {
        String uriStr = call.getString("uri");
        if (uriStr == null || uriStr.isEmpty()) {
            call.reject("Missing video uri.");
            return;
        }
        Uri targetUri = Uri.parse(uriStr);
        ContentResolver resolver = getContext().getContentResolver();
        try {
            if ("file".equals(targetUri.getScheme())) {
                File f = new File(targetUri.getPath());
                boolean ok = f.exists() && f.delete();
                call.resolve(new JSObject().put("deleted", ok));
                return;
            }
            int deleted = resolver.delete(targetUri, null, null);
            call.resolve(new JSObject().put("deleted", deleted > 0));
        } catch (SecurityException se) {
            if (deleteLauncher == null) {
                call.reject("Delete launcher unavailable.");
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                try {
                    PendingIntent pi = MediaStore.createDeleteRequest(resolver, Collections.singletonList(targetUri));
                    pendingDeleteUri = targetUri;
                    pendingDeleteCall = call;
                    IntentSenderRequest req = new IntentSenderRequest.Builder(pi.getIntentSender()).build();
                    deleteLauncher.launch(req);
                } catch (Exception e) {
                    call.reject("Delete request failed: " + e.getMessage());
                }
            } else if (Build.VERSION.SDK_INT == Build.VERSION_CODES.Q && se instanceof RecoverableSecurityException) {
                try {
                    IntentSender sender = ((RecoverableSecurityException) se).getUserAction().getActionIntent().getIntentSender();
                    pendingDeleteUri = targetUri;
                    pendingDeleteCall = call;
                    IntentSenderRequest req = new IntentSenderRequest.Builder(sender).build();
                    deleteLauncher.launch(req);
                } catch (Exception e) {
                    call.reject("Delete consent failed: " + e.getMessage());
                }
            } else {
                call.reject("Permission denied while deleting video.");
            }
        } catch (Exception e) {
            call.reject("Delete failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void shareSavedVideo(PluginCall call) {
        String uriStr = call.getString("uri");
        String mimeType = call.getString("mimeType", "video/mp4");
        if (uriStr == null) {
            call.reject("Missing video uri.");
            return;
        }
        try {
            Uri uri = Uri.parse(uriStr);
            Intent share = new Intent(Intent.ACTION_SEND);
            share.setType(mimeType != null ? mimeType : "video/mp4");
            share.putExtra(Intent.EXTRA_STREAM, uri);
            share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(share, "Share Video");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("Share failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void playSavedVideo(PluginCall call) {
        String uriStr = call.getString("uri");
        String mimeType = call.getString("mimeType", "video/mp4");
        if (uriStr == null) {
            call.reject("Missing video uri.");
            return;
        }
        try {
            Uri uri = Uri.parse(uriStr);
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(uri, mimeType != null ? mimeType : "video/mp4");
            view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(view);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open video player: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openGallery(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setType("video/*");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        } catch (Exception ignored) {}
        call.resolve();
    }
}
